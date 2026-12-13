import { randomUUID } from 'node:crypto';
/**
 * Framework-agnostic HTTP handlers (Web Request → Response). Each Next.js app
 * mounts them from thin `app/api/** /route.ts` files:
 *
 *   import { api } from '@/lib/api';
 *   export const GET = api.availability;
 *
 * Every write endpoint: same-origin check → rate limit → Zod validation →
 * server-side business rules. Nothing priced or scheduled is trusted from the client.
 */
import type { AdminUser, AppointmentType, BookingStatus, ClinicSeed } from '../domain';
import { BOOKING_STATUSES, formatAddress } from '../domain';
import { getEmergencyStatus } from '../booking/emergency';
import { buildIcs } from '../booking/ics';
import { quote } from '../booking/pricing';
import { BookingError, buildPublicBooking, createBooking, finalizePaid, getPublicBooking, verifyPayment } from '../booking/service';
import { ADMIN_COOKIE, clearedCookie, identify, login, logout, readCookie, sessionCookie, type AdminIdentity } from '../admin/auth';
import {
  appointmentPatchSchema,
  changeOwnPassword,
  rxDoctorSchema,
  rxVitalsSchema,
  createStaffAccountWithPassword,
  resetStaffPassword,
  staffDayAvailability,
  toAdminView,
  updateStaffAccount,
  createStaffBooking,
  recordCentrePayment,
} from '../admin/service';
import { canTransition } from '../booking/status';
import { can, canEditClinical, canSeeBooking, COMPLETED_BY_RX_MESSAGE, paysAhead, seesFutureDates, CLINICAL_MESSAGE, FUTURE_MESSAGE, isFutureBooking, isLockedFor, LOCKED_MESSAGE, limitStatuses, ROLE_LABELS, type Permission } from '../admin/roles';
import { emailConfigured, sendStaffPassword } from '../notifications/email';
import { bookingsCsv, exceptionSchema, listRange, noticeSchema, slotBlockSchema, toException } from '../admin/reports';
import { isISODate } from '../booking/time';
import type { ClinicStore } from '../store/types';
import { bookableDates, computeDayAvailability } from '../booking/slots';
import { getOpenStatus } from '../booking/schedule';
import { zonedParts } from '../booking/time';
import { getPaymentProvider, MockProvider } from '../payments';
import { isSameOrigin, rateLimit, safeEqual } from '../security';
import { getStore, isDemoMode } from '../store';
import { availabilityQuerySchema, fieldErrors, mockCheckoutSchema } from '../validation';

type Handler = (req: Request, ctx?: { params: Promise<Record<string, string>> }) => Promise<Response>;

const json = (data: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(data), {
    ...init,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...init.headers },
  });

const problem = (status: number, code: string, message: string, fields?: Record<string, string>) =>
  json({ error: { code, message, fields } }, { status });

function guard(fn: Handler, opts: { write?: boolean; limit?: [bucket: string, max: number, windowMs: number] } = {}): Handler {
  return async (req, ctx) => {
    try {
      if (opts.write && !isSameOrigin(req)) return problem(403, 'FORBIDDEN', 'Cross-site request blocked');
      if (opts.limit) {
        const [bucket, max, windowMs] = opts.limit;
        const rl = await rateLimit(req, bucket, max, windowMs);
        if (!rl.ok)
          return problem(429, 'RATE_LIMITED', 'Too many attempts. Please wait a minute and try again.');
      }
      return await fn(req, ctx);
    } catch (err) {
      if (err instanceof BookingError) return problem(err.status, err.code, err.message, err.fields);
      console.error('[api]', req.method, new URL(req.url).pathname, err);
      return problem(500, 'SERVER_ERROR', 'Something went wrong on our side. Please try again or call the clinic.');
    }
  };
}

async function readJson(req: Request) {
  const text = await req.text();
  if (text.length > 20_000) throw new BookingError('PAYLOAD_TOO_LARGE', 'Request too large', 413);
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new BookingError('BAD_JSON', 'Invalid request body', 400);
  }
}

export function createClinicApi(opts: { seed: ClinicSeed; siteUrl: string }) {
  const store = () => getStore(opts.seed);

  /** Public config: fees for display, services, schedule. */
  const config = guard(async () => {
    const s = await store();
    const [settings, services] = await Promise.all([s.getSettings(), s.listServices()]);
    const now = new Date();
    return json({
      demo: isDemoMode(),
      paymentProvider: getPaymentProvider().name,
      today: zonedParts(now, settings.clinic.timezone).date,
      open: getOpenStatus(settings, now),
      quotes: {
        CONSULTATION: quote('CONSULTATION', settings.rules, settings.clinic.currency),
      },
      holdMinutes: settings.rules.holdMinutes,
      services: services.map(({ slug, title, appointmentType }) => ({ slug, title, appointmentType })),
    });
  });

  /** GET ?type=CONSULTATION → bookable dates in the window (open/closed per day). */
  const dates = guard(async (req) => {
    const type = (new URL(req.url).searchParams.get('type') ?? 'CONSULTATION') as AppointmentType;
    if (!['CONSULTATION', 'EMERGENCY'].includes(type)) return problem(400, 'BAD_TYPE', 'Unknown appointment type');
    const settings = await (await store()).getSettings();
    return json({ dates: bookableDates(settings, type) });
  });

  /** GET ?date=YYYY-MM-DD&type=… → live slot availability (server-computed). */
  const availability = guard(
    async (req) => {
      const parsed = availabilityQuerySchema.safeParse(Object.fromEntries(new URL(req.url).searchParams));
      if (!parsed.success) return problem(422, 'VALIDATION', 'Invalid date or type', fieldErrors(parsed.error));
      const s = await store();
      const now = new Date();
      const settings = await s.getSettings();
      const pool = parsed.data.type === 'EMERGENCY' ? 'EMERGENCY' : 'STANDARD';
      const occupancy = await s.getOccupancy(parsed.data.date, pool, now);
      return json(computeDayAvailability({ ...parsed.data, settings, occupancy, now }));
    },
    { limit: ['availability', 120, 60_000] },
  );

  const emergencyStatus = guard(async () => {
    const s = await store();
    const settings = await s.getSettings();
    const now = new Date();
    const today = zonedParts(now, settings.clinic.timezone).date;
    return json(getEmergencyStatus(settings, await s.getOccupancy(today, 'EMERGENCY', now), now));
  });

  /** POST → validate, hold slot, create payment order. */
  const createBookingHandler = guard(
    async (req) => {
      const result = await createBooking(await store(), await readJson(req));
      return json(result, { status: 201 });
    },
    { write: true, limit: ['booking', 8, 10 * 60_000] },
  );

  /** POST → verify gateway signature on the server and confirm. */
  const verifyPaymentHandler = guard(
    async (req) => json(await verifyPayment(await store(), await readJson(req))),
    { write: true, limit: ['verify', 20, 10 * 60_000] },
  );

  /** POST (demo only) → server-side simulated gateway; returns a server-signed result. */
  const mockCheckout = guard(
    async (req) => {
      const provider = getPaymentProvider();
      if (!(provider instanceof MockProvider)) return problem(404, 'NOT_FOUND', 'Not found');
      const parsed = mockCheckoutSchema.safeParse(await readJson(req));
      if (!parsed.success) return problem(422, 'VALIDATION', 'Invalid request');
      const appt = await (await store()).findByOrderId(parsed.data.orderId);
      if (!appt) return problem(404, 'NOT_FOUND', 'Order not found');
      const result = provider.simulate(parsed.data.orderId, parsed.data.outcome);
      if (!result.ok) await (await store()).markPaymentFailed(parsed.data.orderId, result.reason, result.paymentId);
      return json(result);
    },
    { write: true, limit: ['mock', 30, 10 * 60_000] },
  );

  /** POST from the gateway. Signature-verified, replay-safe, idempotent. */
  const paymentWebhook: Handler = async (req) => {
    try {
      const raw = await req.text();
      const provider = getPaymentProvider();
      const event = provider.parseWebhook(raw, req.headers);
      if (!event) return problem(401, 'BAD_SIGNATURE', 'Invalid signature');
      const s = await store();
      if (!(await s.claimWebhookEvent(provider.name, event.eventId, event.kind))) return json({ ok: true, duplicate: true });
      if (event.kind === 'payment.captured') await finalizePaid(s, event.orderId, event.paymentId, new Date());
      if (event.kind === 'payment.failed') await s.markPaymentFailed(event.orderId, event.reason ?? 'Payment failed', event.paymentId);
      return json({ ok: true });
    } catch (err) {
      console.error('[webhook]', err);
      return problem(500, 'SERVER_ERROR', 'Webhook processing failed'); // provider will retry
    }
  };

  /** GET ?ref=&token= → public booking view (token-gated, no enumeration). */
  const bookingLookup = guard(
    async (req) => {
      const sp = new URL(req.url).searchParams;
      const b = await getPublicBooking(await store(), sp.get('ref') ?? '', sp.get('token') ?? '');
      return b ? json(b) : problem(404, 'NOT_FOUND', 'We could not find that booking. Check the link in your confirmation.');
    },
    { limit: ['lookup', 60, 60_000] },
  );

  /** GET ?ref=&token= → .ics file */
  const bookingIcs = guard(async (req) => {
    const sp = new URL(req.url).searchParams;
    const b = await getPublicBooking(await store(), sp.get('ref') ?? '', sp.get('token') ?? '');
    if (!b) return problem(404, 'NOT_FOUND', 'Booking not found');
    return new Response(buildIcs(b, opts.siteUrl), {
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `attachment; filename="appointment-${b.reference}.ics"`,
        'Cache-Control': 'no-store',
      },
    });
  });

  // ------------------------------------------------------------- admin ----
  // Staff sign in with email + password (accounts in the database) and get an
  // httpOnly session cookie. ADMIN_API_TOKEN (Bearer) still works for scripts.
  const requireAdmin = async (req: Request, perm?: Permission): Promise<AdminIdentity> => {
    const s = await store();
    let who = await identify(s, readCookie(req.headers.get('cookie'), ADMIN_COOKIE));
    if (!who) {
      const expected = process.env.ADMIN_API_TOKEN;
      const got = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '';
      if (expected && expected.length >= 24 && got && safeEqual(expected, got))
        who = { id: 'api-token', email: 'api-token', name: 'API token', role: 'ADMIN' };
    }
    if (!who) throw new BookingError('UNAUTHORIZED', 'Please sign in again', 401);
    if (perm && !can(who.role, perm)) throw new BookingError('FORBIDDEN', 'Your role does not allow this', 403);
    return who;
  };
  const idParam = async (ctx?: { params: Promise<Record<string, string>> }) => {
    const id = (await ctx?.params)?.id;
    if (!id || id.length > 64) throw new BookingError('NOT_FOUND', 'Not found', 404);
    return id;
  };

  const adminLogin = guard(
    async (req) => {
      const body = (await readJson(req)) as { email?: unknown; password?: unknown };
      if (typeof body.email !== 'string' || typeof body.password !== 'string' || body.password.length > 200)
        return problem(422, 'VALIDATION', 'Enter your email and password');
      const result = await login(await store(), body.email, body.password);
      if (!result) return problem(401, 'BAD_LOGIN', 'Wrong email or password');
      return json({ user: result.user }, { headers: { 'Set-Cookie': sessionCookie(result.token, result.expiresAt) } });
    },
    { write: true, limit: ['admin-login', 10, 10 * 60_000] },
  );

  const adminLogout = guard(
    async (req) => {
      await logout(await store(), readCookie(req.headers.get('cookie'), ADMIN_COOKIE));
      return json({ ok: true }, { headers: { 'Set-Cookie': clearedCookie() } });
    },
    { write: true },
  );

  const adminMe = guard(async (req) => json({ user: await requireAdmin(req) }));

  /** POST { currentPassword, password } → changes your own password and signs you out everywhere. */
  const adminChangeOwnPassword = guard(
    async (req) => {
      const who = await requireAdmin(req);
      await changeOwnPassword(await store(), who.id, await readJson(req));
      return json({ ok: true }, { headers: { 'Set-Cookie': clearedCookie() } });
    },
    { write: true, limit: ['pw', 10, 15 * 60_000] },
  );

  const adminAppointments = guard(
    async (req) => {
      const who = await requireAdmin(req, 'bookings.view');
      const sp = new URL(req.url).searchParams;
      const wanted = sp.getAll('status').filter((x): x is BookingStatus => (BOOKING_STATUSES as readonly string[]).includes(x));
      // Doctors and Jr. Doctors only see confirmed / completed bookings, up to today.
      const status = limitStatuses(who.role, wanted);
      if (!status) return json({ items: [] });
      const s = await store();
      const today = zonedParts(new Date(), (await s.getSettings()).clinic.timezone).date;
      const askedTo = sp.get('to') ?? undefined;
      const to = seesFutureDates(who.role) ? askedTo : askedTo && askedTo < today ? askedTo : today;
      const result = await s.listAppointments({
        q: sp.get('q') ?? undefined,
        status,
        type: (sp.get('type') as AppointmentType | null) ?? undefined,
        from: sp.get('from') ?? undefined,
        to,
        limit: Number(sp.get('limit') ?? 50),
        cursor: sp.get('cursor') ?? undefined,
      });
      return json({ ...result, items: result.items.map(toAdminView) });
    },
    { limit: ['admin', 300, 60_000] },
  );

  /** Today at the clinic (its time zone). */
  const clinicToday = async (s: ClinicStore) => zonedParts(new Date(), (await s.getSettings()).clinic.timezone).date;
  const futureProblem = () => problem(409, 'FUTURE_DATE', FUTURE_MESSAGE);

  const adminUpdateStatus = guard(
    async (req) => {
      const who = await requireAdmin(req, 'bookings.edit');
      const body = (await readJson(req)) as { id?: string; status?: BookingStatus; note?: string };
      if (!body.id || !body.status || !(BOOKING_STATUSES as readonly string[]).includes(body.status))
        return problem(422, 'VALIDATION', 'id and a valid status are required');
      const s = await store();
      const current = await s.findById(body.id);
      if (!current) return problem(404, 'NOT_FOUND', 'Booking not found');
      if (isLockedFor(who.role, current.status)) return problem(403, 'LOCKED', LOCKED_MESSAGE);
      if (isFutureBooking(current, await clinicToday(s))) return futureProblem();
      if (body.status === 'COMPLETED') return problem(409, 'COMPLETED_BY_RX', COMPLETED_BY_RX_MESSAGE);
      if (!canTransition(current.status, body.status))
        return problem(409, 'INVALID_TRANSITION', `Cannot change ${current.status} → ${body.status}`);
      try {
        return json(toAdminView(await s.updateStatus(body.id, body.status, who.email, body.note?.slice(0, 500))));
      } catch (e) {
        return problem(409, 'CONFLICT', (e as Error).message);
      }
    },
    { write: true, limit: ['admin', 300, 60_000] },
  );

  /** GET one booking (staff view + the patient slip data for printing). */
  const adminAppointment = guard(
    async (req, ctx) => {
      const who = await requireAdmin(req, 'bookings.view');
      const s = await store();
      const a = await s.findById(await idParam(ctx));
      const today = zonedParts(new Date(), (await s.getSettings()).clinic.timezone).date;
      if (!a || !canSeeBooking(who.role, a, today)) return problem(404, 'NOT_FOUND', 'Booking not found');
      return json({ appointment: toAdminView(a), slip: await buildPublicBooking(s, a) });
    },
    { limit: ['admin', 300, 60_000] },
  );

  /** PATCH patient details / notes. */
  const adminEditAppointment = guard(
    async (req, ctx) => {
      const who = await requireAdmin(req, 'bookings.edit');
      const parsed = appointmentPatchSchema.safeParse(await readJson(req));
      if (!parsed.success) return problem(422, 'VALIDATION', 'Please check the highlighted fields', fieldErrors(parsed.error));
      const s = await store();
      const id = await idParam(ctx);
      const found = await s.findById(id);
      if (!found) return problem(404, 'NOT_FOUND', 'Booking not found');
      if (isLockedFor(who.role, found.status)) return problem(403, 'LOCKED', LOCKED_MESSAGE);
      if (isFutureBooking(found, await clinicToday(s))) return futureProblem();
      try {
        return json(toAdminView(await s.updateDetails(id, parsed.data, who.email)));
      } catch (e) {
        return problem(409, 'CONFLICT', (e as Error).message);
      }
    },
    { write: true, limit: ['admin', 300, 60_000] },
  );

  /**
   * PUT { part: 'vitals' | 'doctor', ...fields } → save one part of the prescription.
   * Nurse's part (vitals, complaints, diagnosis) needs rx.vitals; the doctor's part needs rx.write.
   */
  const adminSavePrescription = guard(
    async (req, ctx) => {
      const body = (await readJson(req)) as { part?: unknown } | null;
      const part = body?.part === 'vitals' ? 'vitals' : 'doctor';
      const who = await requireAdmin(req, part === 'vitals' ? 'rx.vitals' : 'rx.write');
      const parsed = (part === 'vitals' ? rxVitalsSchema : rxDoctorSchema).safeParse({ ...body, part });
      if (!parsed.success) return problem(422, 'VALIDATION', parsed.error.issues[0]?.message ?? 'Please check the prescription', fieldErrors(parsed.error));
      const s = await store();
      const id = await idParam(ctx);
      const found = await s.findById(id);
      const today = zonedParts(new Date(), (await s.getSettings()).clinic.timezone).date;
      if (!found || !canSeeBooking(who.role, found, today)) return problem(404, 'NOT_FOUND', 'Booking not found');
      if (isLockedFor(who.role, found.status)) return problem(403, 'LOCKED', LOCKED_MESSAGE);
      if (isFutureBooking(found, today)) return futureProblem();
      if (!canEditClinical(who.role, found.status)) return problem(409, 'NOT_CONFIRMED', CLINICAL_MESSAGE);
      const by = { name: who.name, role: who.role };
      const input = parsed.data.part === 'vitals' ? { ...parsed.data, recordedBy: by } : { ...parsed.data, signedBy: by };
      try {
        return json(toAdminView(await s.savePrescription(id, input, who.email)));
      } catch (e) {
        return problem(409, 'CONFLICT', (e as Error).message);
      }
    },
    { write: true, limit: ['admin', 300, 60_000] },
  );

  /** POST → Front desk books a patient into a free slot (Confirmed, pay at centre). */
  const adminCreateAppointment = guard(
    async (req) => {
      const who = await requireAdmin(req, 'bookings.edit');
      return json(toAdminView(await createStaffBooking(await store(), await readJson(req), who.email)), { status: 201 });
    },
    { write: true, limit: ['admin', 300, 60_000] },
  );

  /** POST { amount, mode } → money taken at the front desk for a Confirmed booking. */
  const adminCentrePayment = guard(
    async (req, ctx) => {
      const who = await requireAdmin(req, 'bookings.edit');
      return json(
        toAdminView(await recordCentrePayment(await store(), await idParam(ctx), await readJson(req), who.email, new Date(), { allowFuture: paysAhead(who.role) })),
      );
    },
    { write: true, limit: ['admin', 300, 60_000] },
  );

  /** GET ?date= → slots for a day as staff see them (Schedule page). */
  const adminSlots = guard(
    async (req) => {
      await requireAdmin(req, 'bookings.view');
      const sp = new URL(req.url).searchParams;
      const parsed = availabilityQuerySchema.safeParse({ date: sp.get('date'), type: 'CONSULTATION' });
      if (!parsed.success) return problem(422, 'VALIDATION', 'Invalid date');
      return json(await staffDayAvailability(await store(), parsed.data.date, { excludeId: sp.get('exclude') ?? undefined }));
    },
    { limit: ['admin', 300, 60_000] },
  );

  // ---------------------------------------------------- schedule ----
  /** POST { date, type, label, start?, end? } → close a day or set special hours. DELETE ?date= → remove it. */
  const adminSaveException = guard(
    async (req) => {
      await requireAdmin(req, 'schedule.edit');
      const parsed = exceptionSchema.safeParse(await readJson(req));
      if (!parsed.success) return problem(422, 'VALIDATION', parsed.error.issues[0]?.message ?? 'Check the form', fieldErrors(parsed.error));
      const e = toException(parsed.data);
      await (await store()).saveStaffException(e);
      return json(e, { status: 201 });
    },
    { write: true, limit: ['admin', 120, 60_000] },
  );

  const adminDeleteException = guard(
    async (req) => {
      await requireAdmin(req, 'schedule.edit');
      const date = new URL(req.url).searchParams.get('date') ?? '';
      if (!isISODate(date)) return problem(422, 'VALIDATION', 'Invalid date');
      await (await store()).deleteStaffException(date);
      return json({ ok: true });
    },
    { write: true, limit: ['admin', 120, 60_000] },
  );

  /** POST { message, tone, startsOn, endsOn? } → add a website notice. DELETE ?id= → remove it. */
  const adminSaveNotice = guard(
    async (req) => {
      await requireAdmin(req, 'schedule.edit');
      const parsed = noticeSchema.safeParse(await readJson(req));
      if (!parsed.success) return problem(422, 'VALIDATION', parsed.error.issues[0]?.message ?? 'Check the notice', fieldErrors(parsed.error));
      const n = { id: randomUUID(), ...parsed.data, isActive: true, sortOrder: 0 };
      await (await store()).saveStaffNotice(n);
      return json(n, { status: 201 });
    },
    { write: true, limit: ['admin', 120, 60_000] },
  );

  const adminDeleteNotice = guard(
    async (req) => {
      await requireAdmin(req, 'schedule.edit');
      const id = new URL(req.url).searchParams.get('id') ?? '';
      if (!id) return problem(422, 'VALIDATION', 'Missing notice id');
      await (await store()).deleteStaffNotice(id);
      return json({ ok: true });
    },
    { write: true, limit: ['admin', 120, 60_000] },
  );

  /** POST { date, starts[], blocked } → block or unblock slots for online booking. */
  const adminBlockSlots = guard(
    async (req) => {
      await requireAdmin(req, 'schedule.edit');
      const parsed = slotBlockSchema.safeParse(await readJson(req));
      if (!parsed.success) return problem(422, 'VALIDATION', 'Choose a date and at least one time');
      const s = await store();
      for (const start of parsed.data.starts) await s.setSlotBlocked('STANDARD', parsed.data.date, start, parsed.data.blocked);
      return json({ ok: true });
    },
    { write: true, limit: ['admin', 120, 60_000] },
  );

  // ------------------------------------------------------ export ----
  /** GET ?from=&to= → bookings as CSV (opens in Excel / Google Sheets). */
  const adminExport = guard(
    async (req) => {
      await requireAdmin(req, 'payments.view');
      const sp = new URL(req.url).searchParams;
      const from = sp.get('from') ?? '';
      const to = sp.get('to') ?? '';
      if (!isISODate(from) || !isISODate(to) || from > to) return problem(422, 'VALIDATION', 'Choose a valid date range');
      const items = await listRange(await store(), from, to);
      return new Response(bookingsCsv(items), {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="bookings-${from}-to-${to}.csv"`,
          'Cache-Control': 'no-store',
        },
      });
    },
    { limit: ['admin', 60, 60_000] },
  );

  const safeUser = ({ passwordHash: _p, ...u }: AdminUser) => u;

  const adminUsers = guard(
    async (req) => {
      await requireAdmin(req, 'staff.manage');
      return json({ items: (await (await store()).listAdmins()).map(safeUser) });
    },
    { limit: ['admin', 300, 60_000] },
  );

  /**
   * Emails the new password. If email isn't set up (or sending fails), the
   * password comes back once in the response so the admin can pass it on.
   */
  const deliverPassword = async (user: AdminUser, password: string, reset: boolean) => {
    const settings = await (await store()).getSettings();
    if (emailConfigured()) {
      try {
        await sendStaffPassword({ to: user.email, name: user.name, roleLabel: ROLE_LABELS[user.role], password, clinicName: settings.clinic.name, reset });
        return { emailed: true as const };
      } catch (err) {
        console.error('[staff-email]', err);
      }
    }
    return { emailed: false as const, password };
  };

  const adminCreateUser = guard(
    async (req) => {
      await requireAdmin(req, 'staff.manage');
      const { user, password } = await createStaffAccountWithPassword(await store(), await readJson(req));
      return json({ user: safeUser(user), ...(await deliverPassword(user, password, false)) }, { status: 201 });
    },
    { write: true, limit: ['admin', 60, 60_000] },
  );

  /** POST → new random password, emailed to the person; they are signed out everywhere. */
  const adminResetPassword = guard(
    async (req, ctx) => {
      await requireAdmin(req, 'staff.manage');
      const { user, password } = await resetStaffPassword(await store(), await idParam(ctx));
      return json({ user: safeUser(user), ...(await deliverPassword(user, password, true)) });
    },
    { write: true, limit: ['admin', 60, 60_000] },
  );

  const adminUpdateUser = guard(
    async (req, ctx) => {
      const who = await requireAdmin(req);
      const id = await idParam(ctx);
      const body = (await readJson(req)) as Record<string, unknown>;
      if (!can(who.role, 'staff.manage')) return problem(403, 'FORBIDDEN', 'Only admins can do this');
      // Your own password changes only through /api/admin/me/password, which checks the current one.
      if (id === who.id && 'password' in body) return problem(403, 'FORBIDDEN', 'Use the lock icon next to your name to change your password');
      return json(safeUser(await updateStaffAccount(await store(), id, body, who.id)));
    },
    { write: true, limit: ['admin', 60, 60_000] },
  );

  /** Railway health check: app is up and the database answers. */
  const health: Handler = async () => {
    try {
      const s = (await store()) as ClinicStore & { ping?: () => Promise<void> };
      await s.ping?.();
      return json({ ok: true, store: s.kind });
    } catch (err) {
      console.error('[health]', err);
      return json({ ok: false }, { status: 503 });
    }
  };

  /** Helpers for Server Components (no HTTP hop). */
  const server = {
    store,
    async site() {
      const s = await store();
      const [settings, doctor, services, testimonials, gallery] = await Promise.all([
        s.getSettings(),
        s.getDoctor(),
        s.listServices(),
        s.listTestimonials(),
        s.listGallery(),
      ]);
      return { settings, doctor, services, testimonials, gallery, address: formatAddress(settings.clinic.address) };
    },
    async emergency() {
      const s = await store();
      const settings = await s.getSettings();
      const now = new Date();
      return getEmergencyStatus(settings, await s.getOccupancy(zonedParts(now, settings.clinic.timezone).date, 'EMERGENCY', now), now);
    },
    async booking(ref: string, token: string) {
      return getPublicBooking(await store(), ref, token);
    },
  };

  return {
    config,
    dates,
    availability,
    emergencyStatus,
    createBooking: createBookingHandler,
    verifyPayment: verifyPaymentHandler,
    mockCheckout,
    paymentWebhook,
    bookingLookup,
    bookingIcs,
    adminLogin,
    adminLogout,
    adminMe,
    adminChangeOwnPassword,
    adminAppointments,
    adminUpdateStatus,
    adminAppointment,
    adminEditAppointment,
    adminCreateAppointment,
    adminCentrePayment,
    adminSavePrescription,
    adminSlots,
    adminUsers,
    adminCreateUser,
    adminResetPassword,
    adminUpdateUser,
    adminSaveException,
    adminDeleteException,
    adminSaveNotice,
    adminDeleteNotice,
    adminBlockSlots,
    adminExport,
    health,
    server,
  };
}
