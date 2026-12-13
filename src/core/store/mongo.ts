import { randomUUID } from 'node:crypto';
import { MongoClient, MongoServerError, type ClientSession, type Collection, type Db, type Filter } from 'mongodb';
import type {
  AdminRole,
  AdminSession,
  AdminUser,
  AppointmentRecord,
  BookingStatus,
  ClinicSeed,
  PaymentRecord,
  RxPartInput,
  ScheduleException,
  SlotPool,
} from '../domain';
import { normalizeRole } from '../admin/roles';
import { OCCUPYING_STATUSES } from '../domain';
import type { OccupancyMap, SlotOccupancy } from '../booking/slots';
import type { NoticeRecord } from '../../data';
import { canTransition } from '../booking/status';
import { applyPatch, applyPrescription, applyStatus, mergeExceptions, occupies, poolOf } from './shared';
import type {
  AppointmentFilter,
  AppointmentPatch,
  ClinicStore,
  ConfirmPaymentInput,
  ConfirmPaymentResult,
  ContactMessage,
  ContactMessageInput,
  ReserveInput,
  ReserveResult,
} from './types';

/** Documents use the record id as a string `_id`. */
type Doc<T extends { id: string }> = Omit<T, 'id'> & { _id: string };
type AppointmentDoc = Doc<AppointmentRecord>;
type AdminDoc = Doc<AdminUser>;
type SessionDoc = Omit<AdminSession, 'expiresAt' | 'createdAt'> & { _id: string; expiresAt: Date; createdAt: Date };
interface SlotOverrideDoc extends SlotOccupancy {
  _id: string; // `${pool}|${date}|${start}`
  pool: SlotPool;
  date: string;
  start: string;
}
type ContactDoc = Omit<ContactMessage, 'id' | 'createdAt' | 'handledAt'> & { _id: string; createdAt: Date; handledAt?: Date; ipHash?: string };
type ExceptionDoc = ScheduleException & { _id: string };
const toContact = ({ _id, ipHash: _ip, createdAt, handledAt, ...rest }: ContactDoc): ContactMessage => ({
  ...rest,
  id: _id,
  createdAt: createdAt.toISOString(),
  handledAt: handledAt?.toISOString(),
});

interface LockDoc {
  _id: string;
  n: number;
}

function fromDoc<T extends { id: string }>(d: { _id: string } | null): T | null {
  if (!d) return null;
  const { _id, ...rest } = d;
  return { ...rest, id: _id } as unknown as T;
}
const toAppt = (d: { _id: string } | null) => fromDoc<AppointmentRecord>(d);
const toAdmin = (d: { _id: string } | null) => {
  const u = fromDoc<AdminUser>(d);
  if (u) u.role = normalizeRole(u.role); // merged roles: Accounts, Nurse
  return u;
};
const toDoc = <T extends { id: string }>(r: T): Doc<T> => {
  const { id, ...rest } = r;
  return { ...rest, _id: id } as Doc<T>;
};
const isDupKey = (e: unknown) => e instanceof MongoServerError && e.code === 11000;
const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const g = globalThis as unknown as { __lfcMongo?: Promise<MongoClient> };

/**
 * MongoDB (Atlas) store. Content (doctor, services, settings) comes from the
 * site's code; bookings, payments, staff accounts and sessions live in MongoDB.
 *
 * Slot safety: reservations, payment confirmation and rescheduling run in a
 * transaction that first bumps a per-day lock document, so two requests for
 * the same day are serialised (the loser retries) — the same guarantee as
 * SELECT … FOR UPDATE in SQL. Atlas clusters are replica sets, so transactions work.
 */
export class MongoStore implements ClinicStore {
  readonly kind = 'mongo' as const;
  private ready: Promise<Db>;

  constructor(
    private readonly seed: ClinicSeed,
    uri: string,
    private readonly dbName = process.env.MONGODB_DB || undefined,
  ) {
    g.__lfcMongo ??= new MongoClient(uri, { maxPoolSize: 10, retryWrites: true }).connect();
    this.ready = g.__lfcMongo.then(async (client) => {
      const db = client.db(this.dbName);
      await ensureIndexes(db);
      return db;
    });
  }

  private async client() {
    return g.__lfcMongo!;
  }
  private async col<T extends object>(name: string): Promise<Collection<T>> {
    return (await this.ready).collection<T>(name);
  }
  private appts() {
    return this.col<AppointmentDoc>('appointments');
  }

  /** Run `fn` in a transaction holding the lock for one pool+day. */
  private async withDayLock<T>(pool: SlotPool, date: string, fn: (session: ClientSession) => Promise<T>): Promise<T> {
    const locks = await this.col<LockDoc>('locks');
    const key = `${pool}|${date}`;
    try {
      await locks.updateOne({ _id: key }, { $setOnInsert: { n: 0 } }, { upsert: true });
    } catch (e) {
      if (!isDupKey(e)) throw e;
    }
    const session = (await this.client()).startSession();
    try {
      let out!: T;
      await session.withTransaction(
        async () => {
          await locks.updateOne({ _id: key }, { $inc: { n: 1 } }, { session });
          out = await fn(session);
        },
        { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } },
      );
      return out;
    } finally {
      await session.endSession();
    }
  }

  // ------------------------------------------------------------ content ----
  async getSettings() {
    const s = structuredClone(this.seed.settings);
    s.exceptions = mergeExceptions(s.exceptions, await this.listStaffExceptions());
    return s;
  }
  async getDoctor() {
    return structuredClone(this.seed.doctor);
  }
  async listServices(opts?: { includeInactive?: boolean }) {
    return structuredClone(this.seed.services.filter((s) => opts?.includeInactive || s.isActive).sort((a, b) => a.sortOrder - b.sortOrder));
  }
  async listTestimonials(opts?: { includeUnapproved?: boolean }) {
    return structuredClone(
      this.seed.testimonials.filter((t) => opts?.includeUnapproved || (t.status === 'APPROVED' && t.isActive)).sort((a, b) => a.sortOrder - b.sortOrder),
    );
  }
  async listGallery(opts?: { includeInactive?: boolean }) {
    return structuredClone(this.seed.gallery.filter((x) => opts?.includeInactive || x.isActive).sort((a, b) => a.sortOrder - b.sortOrder));
  }

  // ---------------------------------------------------------- occupancy ----
  private poolFilter(pool: SlotPool): Filter<AppointmentDoc> {
    return pool === 'EMERGENCY' ? { type: 'EMERGENCY' } : { type: { $ne: 'EMERGENCY' } };
  }

  async getOccupancy(date: string, pool: SlotPool, now: Date, session?: ClientSession): Promise<OccupancyMap> {
    const map: OccupancyMap = {};
    const overrides = await (await this.col<SlotOverrideDoc>('slotOverrides')).find({ pool, date }, { session }).toArray();
    for (const o of overrides) map[o.start] = { occupied: 0, capacity: o.capacity, disabled: o.disabled };
    const rows = await (await this.appts())
      .find(
        {
          date,
          ...this.poolFilter(pool),
          $or: [
            { status: { $in: [...OCCUPYING_STATUSES] } },
            { status: 'PAYMENT_PENDING', holdExpiresAt: { $gt: now.toISOString() } },
          ],
        },
        { session, projection: { startTime: 1, status: 1, holdExpiresAt: 1 } },
      )
      .toArray();
    for (const a of rows) {
      if (!occupies(a, now)) continue;
      (map[a.startTime] ??= { occupied: 0 }).occupied += 1;
    }
    return map;
  }

  // ------------------------------------------------------------ booking ----
  reserve(input: ReserveInput, now: Date): Promise<ReserveResult> {
    return this.withDayLock(input.pool, input.date, async (session) => {
      const col = await this.appts();
      if (input.appointment.idempotencyKey) {
        const existing = await col.findOne({ idempotencyKey: input.appointment.idempotencyKey }, { session });
        if (existing) return { ok: false, code: 'DUPLICATE', message: 'Booking already created', existing: toAppt(existing)! };
      }
      const occupancy = await this.getOccupancy(input.date, input.pool, now, session);
      const slot = occupancy[input.startTime];
      if (slot?.disabled) return { ok: false, code: 'SLOT_UNAVAILABLE', message: 'That slot is not available' };
      if ((slot?.occupied ?? 0) >= (slot?.capacity ?? input.defaultCapacity))
        return { ok: false, code: 'SLOT_FULL', message: 'That slot was just booked. Please pick another time.' };
      if (input.dailyCap !== undefined) {
        const used = Object.values(occupancy).reduce((n, o) => n + o.occupied, 0);
        if (used >= input.dailyCap) return { ok: false, code: 'SLOT_FULL', message: 'All emergency slots for today are taken.' };
      }
      // Same patient (phone + name), same day, same type, still active → duplicate.
      const sameDay = await col
        .find({ date: input.date, type: input.appointment.type, 'patient.contactNumber': input.appointment.patient.contactNumber }, { session })
        .toArray();
      const dup = sameDay.find(
        (a) => a.patient.patientName.toLowerCase() === input.appointment.patient.patientName.toLowerCase() && occupies(a, now),
      );
      if (dup)
        return {
          ok: false,
          code: 'DUPLICATE',
          message: `${dup.patient.patientName} already has a booking on this day (${dup.reference}). Please call the centre to change it.`,
        };

      const ts = now.toISOString();
      const record: AppointmentRecord = { ...structuredClone(input.appointment), id: randomUUID(), payments: [], createdAt: ts, updatedAt: ts };
      await col.insertOne(stripUndefined(toDoc(record)), { session });
      return { ok: true, appointment: record };
    });
  }

  async findByIdempotencyKey(key: string) {
    return toAppt(await (await this.appts()).findOne({ idempotencyKey: key }));
  }
  async findByReference(reference: string) {
    return toAppt(await (await this.appts()).findOne({ reference }));
  }
  async findByOrderId(orderId: string) {
    return toAppt(await (await this.appts()).findOne({ 'payments.providerOrderId': orderId }));
  }
  async findById(id: string) {
    return toAppt(await (await this.appts()).findOne({ _id: id }));
  }

  async addPayment(appointmentId: string, payment: Omit<PaymentRecord, 'id' | 'createdAt' | 'refundedAmount'>) {
    const record: PaymentRecord = { ...payment, id: randomUUID(), refundedAmount: 0, createdAt: new Date().toISOString() };
    const res = await (await this.appts()).updateOne(
      { _id: appointmentId },
      { $push: { payments: stripUndefined(record) }, $set: { updatedAt: record.createdAt } },
    );
    if (!res.matchedCount) throw new Error('Appointment not found');
    return record;
  }

  async confirmPayment(input: ConfirmPaymentInput): Promise<ConfirmPaymentResult> {
    const found = await this.findByOrderId(input.providerOrderId);
    if (!found) return { outcome: 'NOT_FOUND' };
    return this.withDayLock(poolOf(found), found.date, async (session) => {
      const col = await this.appts();
      const a = toAppt(await col.findOne({ _id: found.id }, { session }));
      if (!a) return { outcome: 'NOT_FOUND' } as const;
      const payment = a.payments.find((p) => p.providerOrderId === input.providerOrderId)!;
      if (payment.status === 'PAID' && (a.status === 'CONFIRMED' || a.status === 'RESCHEDULED'))
        return { outcome: 'ALREADY_CONFIRMED', appointment: a } as const;

      const ts = input.now.toISOString();
      payment.status = 'PAID';
      payment.providerPaymentId = input.providerPaymentId;
      payment.paidAt = ts;
      a.updatedAt = ts;

      let outcome: 'CONFIRMED' | 'LATE_REFUND_REQUIRED' = 'CONFIRMED';
      const holdLive = a.status === 'PAYMENT_PENDING' && !!a.holdExpiresAt && new Date(a.holdExpiresAt) > input.now;
      if (!holdLive && a.status === 'PAYMENT_PENDING') {
        const occ = await this.getOccupancy(a.date, poolOf(a), input.now, session);
        const s = occ[a.startTime];
        if (s?.disabled || (s?.occupied ?? 0) >= (s?.capacity ?? input.defaultCapacity(a))) outcome = 'LATE_REFUND_REQUIRED';
      }
      if (outcome === 'CONFIRMED') {
        a.status = 'CONFIRMED';
        a.confirmedAt = ts;
        a.holdExpiresAt = undefined;
      } else {
        a.status = 'REFUND_PENDING';
      }
      await col.replaceOne({ _id: a.id }, stripUndefined(toDoc(a)), { session });
      return { outcome, appointment: a };
    });
  }

  async markPaymentFailed(providerOrderId: string, reason: string, providerPaymentId?: string) {
    await (await this.appts()).updateMany(
      { 'payments.providerOrderId': providerOrderId },
      {
        $set: {
          'payments.$[p].status': 'FAILED',
          'payments.$[p].failureReason': reason,
          ...(providerPaymentId ? { 'payments.$[p].providerPaymentId': providerPaymentId } : {}),
          updatedAt: new Date().toISOString(),
        },
      },
      { arrayFilters: [{ 'p.providerOrderId': providerOrderId, 'p.status': { $ne: 'PAID' } }] },
    );
  }

  async claimWebhookEvent(provider: string, eventId: string, type: string) {
    try {
      await (await this.col<{ _id: string; type: string; at: Date }>('webhookEvents')).insertOne({ _id: `${provider}:${eventId}`, type, at: new Date() });
      return true;
    } catch (e) {
      if (isDupKey(e)) return false;
      throw e;
    }
  }

  async updateStatus(id: string, to: BookingStatus, actor = 'system', note?: string) {
    const col = await this.appts();
    const a = toAppt(await col.findOne({ _id: id }));
    if (!a) throw new Error('Appointment not found');
    if (!canTransition(a.status, to)) throw new Error(`Cannot change ${a.status} → ${to}`);
    const next = applyStatus(a, to, actor, new Date(), note);
    // Optimistic check: only apply if nobody changed the status in between.
    const res = await col.replaceOne({ _id: id, status: a.status, updatedAt: a.updatedAt }, stripUndefined(toDoc(next)));
    if (!res.matchedCount) throw new Error('This booking was changed by someone else. Reload and try again.');
    return next;
  }

  async listAppointments(f: AppointmentFilter) {
    const q: Filter<AppointmentDoc> = {};
    if (f.status?.length) q.status = { $in: f.status };
    if (f.type) q.type = f.type;
    if (f.from || f.to) q.date = { ...(f.from ? { $gte: f.from } : {}), ...(f.to ? { $lte: f.to } : {}) };
    if (f.paymentStatus) q['payments.status'] = f.paymentStatus;
    const term = f.q?.trim();
    if (term) {
      const rx = new RegExp(escapeRegex(term), 'i');
      q.$or = [{ reference: rx }, { 'patient.patientName': rx }, { 'patient.contactNumber': rx }];
    }
    const limit = Math.min(f.limit ?? 50, 200);
    const skip = Math.max(0, Number(f.cursor ?? 0) || 0);
    const rows = await (await this.appts()).find(q).sort({ scheduledStart: 1, _id: 1 }).skip(skip).limit(limit + 1).toArray();
    let items = rows.slice(0, limit).map((d) => toAppt(d)!);
    // "Latest payment" semantics, same as the other stores.
    if (f.paymentStatus) items = items.filter((a) => a.payments.at(-1)?.status === f.paymentStatus);
    return { items, nextCursor: rows.length > limit ? String(skip + limit) : undefined };
  }

  async createContactMessage(input: ContactMessageInput) {
    const id = randomUUID();
    await (await this.col<ContactMessageInput & { _id: string; createdAt: Date }>('contactMessages')).insertOne(
      stripUndefined({ ...input, _id: id, createdAt: new Date() }),
    );
    return { id };
  }

  async listContactMessages(opts?: { limit?: number }) {
    const rows = await (await this.col<ContactDoc>('contactMessages'))
      .find({})
      .sort({ createdAt: -1 })
      .limit(Math.min(opts?.limit ?? 200, 500))
      .toArray();
    return rows.map(toContact);
  }
  async setContactMessageHandled(id: string, handled: boolean, actor: string) {
    const col = await this.col<ContactDoc>('contactMessages');
    const update = handled
      ? { $set: { handled: true, handledBy: actor, handledAt: new Date() } }
      : { $set: { handled: false }, $unset: { handledBy: '' as const, handledAt: '' as const } };
    const doc = await col.findOneAndUpdate({ _id: id }, update, { returnDocument: 'after' });
    return doc ? toContact(doc) : null;
  }

  // ---------------------------------------------------------- schedule ----
  private exceptionsCol() {
    return this.col<ExceptionDoc>('scheduleExceptions');
  }
  async listStaffExceptions() {
    const rows = await (await this.exceptionsCol()).find({}).sort({ date: 1 }).toArray();
    return rows.map(({ _id: _d, ...e }) => e as ScheduleException);
  }
  async saveStaffException(e: ScheduleException) {
    await (await this.exceptionsCol()).replaceOne({ _id: e.date }, stripUndefined({ ...e, _id: e.date }), { upsert: true });
  }
  async deleteStaffException(date: string) {
    await (await this.exceptionsCol()).deleteOne({ _id: date });
  }
  private noticesCol() {
    return this.col<NoticeRecord & { _id: string }>('notices');
  }
  async listStaffNotices() {
    const rows = await (await this.noticesCol()).find({}).sort({ startsOn: -1 }).toArray();
    return rows.map(({ _id: _i, ...n }) => n as NoticeRecord);
  }
  async saveStaffNotice(n: NoticeRecord) {
    await (await this.noticesCol()).replaceOne({ _id: n.id }, stripUndefined({ ...n, _id: n.id }), { upsert: true });
  }
  async deleteStaffNotice(id: string) {
    await (await this.noticesCol()).deleteOne({ _id: id });
  }
  async listSlotBlocks(pool: SlotPool, date: string) {
    const rows = await (await this.col<SlotOverrideDoc>('slotOverrides')).find({ pool, date, disabled: true }).sort({ start: 1 }).toArray();
    return rows.map((r) => ({ start: r.start, disabled: true }));
  }
  async setSlotBlocked(pool: SlotPool, date: string, start: string, disabled: boolean) {
    const col = await this.col<SlotOverrideDoc>('slotOverrides');
    const _id = `${pool}|${date}|${start}`;
    if (disabled) await col.updateOne({ _id }, { $set: { pool, date, start, disabled: true }, $setOnInsert: { occupied: 0 } }, { upsert: true });
    else await col.deleteOne({ _id });
  }

  // ------------------------------------------------------------ staff ----
  async updateDetails(id: string, patch: AppointmentPatch, actor: string) {
    const col = await this.appts();
    const a = toAppt(await col.findOne({ _id: id }));
    if (!a) throw new Error('Appointment not found');
    const next = applyPatch(a, patch, actor, new Date());
    if (!next) return a;
    const res = await col.replaceOne({ _id: id, updatedAt: a.updatedAt }, stripUndefined(toDoc(next)));
    if (!res.matchedCount) throw new Error('This booking was changed by someone else. Reload and try again.');
    return next;
  }

  async savePrescription(id: string, rx: RxPartInput, actor: string) {
    const col = await this.appts();
    const a = toAppt(await col.findOne({ _id: id }));
    if (!a) throw new Error('Appointment not found');
    const next = applyPrescription(a, rx, actor, new Date());
    const res = await col.replaceOne({ _id: id, updatedAt: a.updatedAt }, stripUndefined(toDoc(next)));
    if (!res.matchedCount) throw new Error('This booking was changed by someone else. Reload and try again.');
    return next;
  }

  private admins() {
    return this.col<AdminDoc>('adminUsers');
  }
  async countAdmins() {
    return (await this.admins()).countDocuments();
  }
  async listAdmins() {
    return (await (await this.admins()).find().sort({ createdAt: 1 }).toArray()).map((d) => toAdmin(d)!);
  }
  async findAdminByEmail(email: string) {
    return toAdmin(await (await this.admins()).findOne({ email: email.toLowerCase() }));
  }
  async findAdminById(id: string) {
    return toAdmin(await (await this.admins()).findOne({ _id: id }));
  }
  async createAdmin(input: { email: string; name: string; mobile?: string; role: AdminRole; passwordHash: string }) {
    const u: AdminUser = { ...input, email: input.email.toLowerCase(), id: randomUUID(), active: true, createdAt: new Date().toISOString() };
    try {
      await (await this.admins()).insertOne(toDoc(u));
    } catch (e) {
      if (isDupKey(e)) throw new Error('An account with this email already exists');
      throw e;
    }
    return u;
  }
  async updateAdmin(id: string, patch: Partial<Pick<AdminUser, 'name' | 'role' | 'passwordHash' | 'active' | 'lastLoginAt'>>) {
    const d = await (await this.admins()).findOneAndUpdate({ _id: id }, { $set: stripUndefined(patch) }, { returnDocument: 'after' });
    if (!d) throw new Error('Account not found');
    return toAdmin(d)!;
  }

  private sessions() {
    return this.col<SessionDoc>('adminSessions');
  }
  async createSession(s: AdminSession) {
    await (await this.sessions()).insertOne({ _id: s.tokenHash, tokenHash: s.tokenHash, userId: s.userId, expiresAt: new Date(s.expiresAt), createdAt: new Date(s.createdAt) });
  }
  async findSession(tokenHash: string, now: Date) {
    const d = await (await this.sessions()).findOne({ _id: tokenHash, expiresAt: { $gt: now } });
    return d ? { tokenHash: d.tokenHash, userId: d.userId, expiresAt: d.expiresAt.toISOString(), createdAt: d.createdAt.toISOString() } : null;
  }
  async deleteSession(tokenHash: string) {
    await (await this.sessions()).deleteOne({ _id: tokenHash });
  }
  async deleteSessionsForUser(userId: string) {
    await (await this.sessions()).deleteMany({ userId });
  }

  /** Health check: round-trip to the database. */
  async ping() {
    await (await this.ready).command({ ping: 1 });
  }
}

/** MongoDB stores `undefined` as null; drop it so optional fields stay absent. */
function stripUndefined<T>(v: T): T {
  if (Array.isArray(v)) return v.map(stripUndefined) as T;
  if (v && typeof v === 'object' && !(v instanceof Date)) {
    return Object.fromEntries(
      Object.entries(v as Record<string, unknown>)
        .filter(([, x]) => x !== undefined)
        .map(([k, x]) => [k, stripUndefined(x)]),
    ) as T;
  }
  return v;
}

async function ensureIndexes(db: Db) {
  await Promise.all([
    db.collection('appointments').createIndexes([
      { key: { reference: 1 }, unique: true },
      { key: { idempotencyKey: 1 }, unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } },
      { key: { date: 1, type: 1, status: 1 } },
      { key: { 'payments.providerOrderId': 1 } },
      { key: { 'patient.contactNumber': 1 } },
      { key: { scheduledStart: 1 } },
    ]),
    db.collection('slotOverrides').createIndex({ pool: 1, date: 1 }),
    db.collection('adminUsers').createIndex({ email: 1 }, { unique: true }),
    db.collection('adminSessions').createIndexes([{ key: { expiresAt: 1 }, expireAfterSeconds: 0 }, { key: { userId: 1 } }]),
    db.collection('webhookEvents').createIndex({ at: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 }),
  ]);
}
