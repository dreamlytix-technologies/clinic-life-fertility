import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import type { AppointmentRecord, ClinicSettings } from '../domain';
import { ADMIN_ROLES, balanceDue, CENTRE_PROVIDER, formatMoney, GENDERS, PAY_MODES, VISIT_REASONS } from '../domain';
import { generateAccessToken, generateReference } from '../security';
import { consultationFeeOn } from '../booking/pricing';
import { BookingError } from '../booking/service';
import { assertSlotBookable, computeDayAvailability } from '../booking/slots';
import { isHHmm, isISODate, zonedParts } from '../booking/time';
import { FUTURE_MESSAGE, isFutureBooking } from './roles';
import type { ClinicStore } from '../store/types';
import { personName, phoneSchema } from '../validation';
import { generatePassword, hashPassword, MIN_PASSWORD, verifyPassword } from './auth';

/** Staff can book further ahead than patients and right up to the slot start. */
const STAFF_WINDOW_DAYS = 90;
export const staffSettings = (s: ClinicSettings): ClinicSettings => ({
  ...s,
  rules: { ...s.rules, bookingWindowDays: Math.max(s.rules.bookingWindowDays, STAFF_WINDOW_DAYS), minLeadMinutes: 0 },
});

const optionalText = (max: number) => z.string().trim().max(max, `Please keep this under ${max} characters`);

export const appointmentPatchSchema = z
  .object({
    patientName: personName("the patient's name"),
    age: z.number({ error: 'Enter age in years' }).int('Use whole years').min(0).max(120),
    gender: z.enum(GENDERS, { error: 'Choose gender' }),
    contactNumber: phoneSchema,
    email: z.union([z.literal(''), z.email('Enter a valid email')]),
    reason: optionalText(300),
    staffNote: optionalText(1000),
  })
  .partial();

const rxText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters`)
    .optional()
    .transform((v) => (v ? v : undefined));

/** Nurse's part: vitals, complaints, diagnosis. */
export const rxVitalsSchema = z
  .object({
    part: z.literal('vitals'),
    complaints: rxText(1000),
    vitals: z
      .object({ weight: rxText(20), bp: rxText(20), lmp: rxText(20) })
      .optional()
      .transform((v) => (v && (v.weight || v.bp || v.lmp) ? v : undefined)),
    diagnosis: rxText(500),
  })
  .refine((v) => v.vitals || v.complaints || v.diagnosis, { message: 'Fill in at least one: weight, BP, LMP, complaints or diagnosis' });

/** Doctor's part. Empty medicine rows are dropped. */
export const rxDoctorSchema = z
  .object({
    part: z.literal('doctor'),
    medicines: z
      .array(
        z.object({
          name: z.string().trim().max(120, 'Medicine name is too long'),
          dose: rxText(40),
          when: rxText(60),
          duration: rxText(40),
        }),
      )
      .max(30, 'Up to 30 medicines')
      .default([])
      .transform((rows) => rows.filter((m) => m.name.length > 0)),
    tests: rxText(1000),
    advice: rxText(2000),
    followUp: z
      .string()
      .optional()
      .transform((v) => (v ? v : undefined))
      .refine((v) => v === undefined || isISODate(v), 'Choose a valid follow-up date'),
  })
  .refine((v) => v.medicines.length > 0 || v.advice || v.tests, {
    message: 'Write at least one medicine, tests or advice',
  });

export const adminCreateSchema = z.object({
  name: z.string().trim().min(2, 'Enter a name').max(80),
  email: z.email('Enter a valid email').transform((e) => e.toLowerCase()),
  mobile: z
    .union([z.literal(''), phoneSchema])
    .optional()
    .transform((m) => m || undefined),
  role: z.enum(ADMIN_ROLES),
  /** Left out by the staff panel: the server makes one and emails it. */
  password: z.string().min(MIN_PASSWORD, `At least ${MIN_PASSWORD} characters`).max(200).optional(),
});

export const adminUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    role: z.enum(ADMIN_ROLES),
    active: z.boolean(),
    password: z.string().min(MIN_PASSWORD, `At least ${MIN_PASSWORD} characters`).max(200),
  })
  .partial();

/** Staff-facing booking: everything except the access-token hash. */
export const toAdminView = ({ accessTokenHash: _h, ...a }: AppointmentRecord) => a;
export type AdminAppointment = ReturnType<typeof toAdminView>;

/** Slots on a date as staff see them, with this booking's own seat counted as free. */
export async function staffDayAvailability(store: ClinicStore, date: string, opts: { excludeId?: string; now?: Date } = {}) {
  const now = opts.now ?? new Date();
  const settings = staffSettings(await store.getSettings());
  const occupancy = await store.getOccupancy(date, 'STANDARD', now);
  if (opts.excludeId) {
    const self = await store.findById(opts.excludeId);
    const seat = self?.date === date ? occupancy[self.startTime] : undefined;
    if (seat && seat.occupied > 0) seat.occupied -= 1;
  }
  return computeDayAvailability({ date, type: 'CONSULTATION', settings, occupancy, now });
}

export async function createStaffAccount(store: ClinicStore, body: unknown) {
  return (await createStaffAccountWithPassword(store, body)).user;
}

/** Creates the account; when no password is given, makes a random one and returns it (to email). */
export async function createStaffAccountWithPassword(store: ClinicStore, body: unknown) {
  const parsed = adminCreateSchema.safeParse(body);
  if (!parsed.success) throw new BookingError('VALIDATION', parsed.error.issues[0]?.message ?? 'Check the form', 422);
  const { password: given, mobile, ...rest } = parsed.data;
  const password = given ?? generatePassword();
  try {
    const user = await store.createAdmin({ ...rest, ...(mobile ? { mobile } : {}), passwordHash: await hashPassword(password) });
    return { user, password };
  } catch (e) {
    throw new BookingError('EMAIL_TAKEN', (e as Error).message, 409);
  }
}

/** Sets a new random password and signs the person out everywhere. */
export async function resetStaffPassword(store: ClinicStore, id: string) {
  const target = await store.findAdminById(id);
  if (!target) throw new BookingError('NOT_FOUND', 'Account not found', 404);
  const password = generatePassword();
  const user = await store.updateAdmin(id, { passwordHash: await hashPassword(password) });
  await store.deleteSessionsForUser(id);
  return { user, password };
}

export const changeOwnPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password').max(200),
    password: z.string().min(MIN_PASSWORD, `At least ${MIN_PASSWORD} characters`).max(200),
  })
  .refine((v) => v.password !== v.currentPassword, { message: 'The new password must be different from the current one', path: ['password'] });

/**
 * A signed-in person changes their own password. The current password must be right,
 * so a session left open on a shared computer cannot be used to take over the account.
 * Signs the account out everywhere.
 */
export async function changeOwnPassword(store: ClinicStore, userId: string, body: unknown) {
  const parsed = changeOwnPasswordSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new BookingError('VALIDATION', issue?.message ?? 'Check the form', 422, issue?.path[0] ? { [String(issue.path[0])]: issue.message } : undefined);
  }
  const user = await store.findAdminById(userId);
  if (!user || !user.active) throw new BookingError('NOT_FOUND', 'Account not found', 404);
  if (!(await verifyPassword(parsed.data.currentPassword, user.passwordHash)))
    throw new BookingError('BAD_PASSWORD', 'Your current password is not correct', 422, { currentPassword: 'Your current password is not correct' });
  await store.updateAdmin(userId, { passwordHash: await hashPassword(parsed.data.password) });
  await store.deleteSessionsForUser(userId);
}

export async function updateStaffAccount(store: ClinicStore, id: string, body: unknown, actorId: string) {
  const parsed = adminUpdateSchema.safeParse(body);
  if (!parsed.success) throw new BookingError('VALIDATION', parsed.error.issues[0]?.message ?? 'Check the form', 422);
  const { password, ...rest } = parsed.data;
  const target = await store.findAdminById(id);
  if (!target) throw new BookingError('NOT_FOUND', 'Account not found', 404);

  // Never leave the clinic without an active owner account.
  if (target.role === 'ADMIN' && (rest.active === false || (rest.role !== undefined && rest.role !== 'ADMIN'))) {
    const owners = (await store.listAdmins()).filter((u) => u.role === 'ADMIN' && u.active && u.id !== id);
    if (!owners.length) throw new BookingError('LAST_ADMIN', 'Keep at least one active admin account', 409);
  }
  if (id === actorId && rest.active === false) throw new BookingError('SELF', 'You cannot deactivate your own account', 409);

  const updated = await store.updateAdmin(id, { ...rest, ...(password ? { passwordHash: await hashPassword(password) } : {}) });
  // Password change or deactivation signs the account out everywhere.
  if (password || rest.active === false) await store.deleteSessionsForUser(id);
  return updated;
}

/* ------------------------------------------------------------------ front desk */

/** Front desk books a patient into a free slot: saved as Confirmed, nothing paid yet (offline). */
export const staffBookingSchema = z.object({
  date: z.string().refine(isISODate, 'Choose a date'),
  slot: z.string().refine(isHHmm, 'Choose a time slot'),
  patientName: personName("the patient's name"),
  age: z.number({ error: 'Enter age in years' }).int('Use whole years').min(1, 'Enter age in years').max(120),
  gender: z.enum(GENDERS, { error: 'Choose gender' }),
  contactNumber: phoneSchema,
  email: z.union([z.literal(''), z.email('Enter a valid email')]).optional(),
  visitReason: z.enum(VISIT_REASONS, { error: 'Choose the reason for the visit' }),
  reason: optionalText(300).optional(),
});

export async function createStaffBooking(store: ClinicStore, body: unknown, actor: string, now = new Date()) {
  const parsed = staffBookingSchema.safeParse(body);
  if (!parsed.success) throw new BookingError('VALIDATION', 'Please check the highlighted fields', 422, fieldErrorsOf(parsed.error));
  const b = parsed.data;
  const day = await staffDayAvailability(store, b.date, { now });
  const check = assertSlotBookable(day, b.slot);
  if (!check.ok) throw new BookingError(check.code, check.message, 409);

  const [settings, doctor] = await Promise.all([store.getSettings(), store.getDoctor()]);
  const { hash } = generateAccessToken();
  const reserved = await store.reserve(
    {
      pool: 'STANDARD',
      date: b.date,
      startTime: check.slot.start,
      endTime: check.slot.end,
      defaultCapacity: check.slot.capacity,
      appointment: {
        reference: generateReference(settings.rules.referencePrefix, b.date),
        accessTokenHash: hash,
        type: 'CONSULTATION',
        status: 'CONFIRMED',
        doctorId: doctor.id,
        visitReason: b.visitReason,
        patient: { patientName: b.patientName, age: b.age, gender: b.gender, contactNumber: b.contactNumber, email: b.email || undefined },
        date: b.date,
        startTime: check.slot.start,
        endTime: check.slot.end,
        scheduledStart: check.slot.startsAt,
        scheduledEnd: new Date(new Date(check.slot.startsAt).getTime() + settings.rules.slotDurationMinutes * 60_000).toISOString(),
        reason: b.reason || undefined,
        // Booked at the desk: nothing paid online, the whole fee is collected with "Payment".
        consultationFee: consultationFeeOn(settings.rules, b.date),
        advanceAmount: 0,
        currency: settings.clinic.currency,
        idempotencyKey: `staff-${randomUUID()}`,
        confirmedAt: now.toISOString(),
        staffNote: `Booked at the front desk by ${actor}`,
      },
    },
    now,
  );
  if (!reserved.ok) throw new BookingError(reserved.code, reserved.message, 409);
  return reserved.appointment;
}

/** Money taken at the front desk for a Confirmed booking (up to the balance due). */
export const centrePaymentSchema = z.object({
  amount: z.number({ error: 'Enter the amount' }).int('Enter the amount in paise').positive('Enter the amount'), // paise, like every amount in the app
  mode: z.enum(PAY_MODES, { error: 'Choose Cash or UPI' }),
  /** UPI only: the transaction number (UTR / reference) from the UPI app. Spaces are ignored. */
  upiRef: z.string().optional(),
  /** The front desk checks the patient's details in the same popup and can correct them. */
  patient: z
    .object({
      patientName: personName("the patient's name"),
      age: z.number({ error: 'Enter age in years' }).int('Use whole years').min(1, 'Enter age in years').max(120),
      gender: z.enum(GENDERS, { error: 'Choose gender' }),
      contactNumber: phoneSchema,
      email: z.union([z.literal(''), z.email('Enter a valid email')]),
    })
    .optional(),
}).superRefine((v, ctx) => {
  if (v.mode !== 'UPI') return;
  const ref = (v.upiRef ?? '').replace(/\s+/g, '');
  if (!ref) ctx.addIssue({ code: 'custom', path: ['upiRef'], message: 'Enter the UPI transaction number' });
  else if (!/^[A-Za-z0-9]{6,35}$/.test(ref)) ctx.addIssue({ code: 'custom', path: ['upiRef'], message: 'Use 6–35 letters or digits, as shown in the UPI app' });
});

/** `allowFuture`: Admin may take payment ahead of the visit day (see `paysAhead`). */
export async function recordCentrePayment(store: ClinicStore, id: string, body: unknown, actor: string, now = new Date(), opts: { allowFuture?: boolean } = {}) {
  const parsed = centrePaymentSchema.safeParse(body);
  if (!parsed.success) throw new BookingError('VALIDATION', 'Please check the highlighted fields', 422, fieldErrorsOf(parsed.error));
  const a = await store.findById(id);
  if (!a) throw new BookingError('NOT_FOUND', 'Booking not found', 404);
  if (a.status !== 'CONFIRMED') throw new BookingError('INVALID_STATUS', 'Payment can be taken only for a Confirmed booking', 409);
  const today = zonedParts(now, (await store.getSettings()).clinic.timezone).date;
  if (isFutureBooking(a, today) && !opts.allowFuture) throw new BookingError('FUTURE_DATE', FUTURE_MESSAGE, 409);
  const due = balanceDue(a);
  if (due <= 0) throw new BookingError('ALREADY_PAID', 'This booking is already fully paid', 409);
  if (parsed.data.amount > due)
    throw new BookingError('TOO_MUCH', `More than the balance due (${formatMoney(due, a.currency)})`, 422, { amount: `At most ${formatMoney(due, a.currency)}` });
  const upiRef = parsed.data.mode === 'UPI' ? parsed.data.upiRef!.replace(/\s+/g, '').toUpperCase() : undefined;
  if (upiRef && a.payments.some((p) => p.transactionNo === upiRef))
    throw new BookingError('DUPLICATE_UPI', 'This UPI transaction number is already recorded for this booking', 409, { upiRef: 'Already recorded for this booking' });
  // Corrections to the patient's details are saved first (recorded in history; nothing changes if they are the same).
  if (parsed.data.patient) await store.updateDetails(id, parsed.data.patient, actor);
  await store.addPayment(id, {
    provider: CENTRE_PROVIDER,
    providerOrderId: `CENTRE-${randomUUID().slice(0, 8).toUpperCase()}`,
    providerPaymentId: parsed.data.mode,
    transactionNo: upiRef,
    amount: parsed.data.amount,
    currency: a.currency,
    status: 'PAID',
    paidAt: now.toISOString(),
  });
  return (await store.findById(id))!;
}

function fieldErrorsOf(e: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of e.issues) {
    // Nested fields (patient.contactNumber) are reported by their own name.
    const k = String(i.path.at(-1) ?? '');
    if (k && !out[k]) out[k] = i.message;
  }
  return out;
}
