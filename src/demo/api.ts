/**
 * The demo's stand-in for a backend. The forms call `demoFetch` exactly as they would call `fetch`,
 * and get a normal Response, but everything runs in this browser on the sample data (see store.ts).
 * The same booking and permission rules apply as in the real app.
 */
import { identify, login, logout, type AdminIdentity } from '@/core/admin/auth';
import { exceptionSchema, noticeSchema, slotBlockSchema, toException } from '@/core/admin/reports';
import { can, canEditClinical, canSeeBooking, CLINICAL_MESSAGE, FUTURE_MESSAGE, isFutureBooking, isLockedFor, LOCKED_MESSAGE, paysAhead, type Permission } from '@/core/admin/roles';
import {
  appointmentPatchSchema,
  changeOwnPassword,
  createStaffAccountWithPassword,
  createStaffBooking,
  recordCentrePayment,
  resetStaffPassword,
  rxDoctorSchema,
  rxVitalsSchema,
  staffDayAvailability,
  toAdminView,
  updateStaffAccount,
} from '@/core/admin/service';
import { BookingError, createBooking, verifyPayment } from '@/core/booking/service';
import { bookableDates, computeDayAvailability } from '@/core/booking/slots';
import { isISODate, zonedParts } from '@/core/booking/time';
import type { AdminUser } from '@/core/domain';
import { randomId } from '@/core/ids';
import { simulatePayment } from '@/core/payments';
import type { ClinicStore } from '@/core/store/types';
import { availabilityQuerySchema, fieldErrors, mockCheckoutSchema } from '@/core/validation';
import { demoStore, saveDemo, sessionToken, setSessionToken } from './store';

interface Call {
  store: ClinicStore;
  query: URLSearchParams;
  body: unknown;
  /** The :id in the path. */
  id: string;
}
type Handler = (c: Call) => Promise<unknown>;

/** The signed-in staff member, or null. */
export const currentAdmin = async () => identify(await demoStore(), sessionToken());

async function staff(store: ClinicStore, perm?: Permission): Promise<AdminIdentity> {
  const who = await identify(store, sessionToken());
  if (!who) throw new BookingError('UNAUTHORIZED', 'Please sign in again', 401);
  if (perm && !can(who.role, perm)) throw new BookingError('FORBIDDEN', 'Your role does not allow this', 403);
  return who;
}

const clinicToday = async (s: ClinicStore) => zonedParts(new Date(), (await s.getSettings()).clinic.timezone).date;

/** Zod result → its data, or a 422 with the first message. */
function valid<T>(r: { success: true; data: T } | { success: false; error: Parameters<typeof fieldErrors>[0] }, message?: string): T {
  if (r.success) return r.data;
  throw new BookingError('VALIDATION', message ?? r.error.issues[0]?.message ?? 'Check the form', 422, fieldErrors(r.error));
}

const safeUser = ({ passwordHash: _p, ...u }: AdminUser) => u;

const routes: [method: string, path: string, handler: Handler][] = [
  // ------------------------------------------------ patient booking ----
  ['GET', 'dates', async ({ store }) => ({ dates: bookableDates(await store.getSettings(), 'CONSULTATION') })],
  [
    'GET',
    'availability',
    async ({ store, query }) => {
      const q = valid(availabilityQuerySchema.safeParse(Object.fromEntries(query)), 'Invalid date or type');
      const now = new Date();
      const occupancy = await store.getOccupancy(q.date, 'STANDARD', now);
      return computeDayAvailability({ ...q, settings: await store.getSettings(), occupancy, now });
    },
  ],
  ['POST', 'bookings', ({ store, body }) => createBooking(store, body)],
  [
    'POST',
    'payments/mock-checkout',
    async ({ store, body }) => {
      const { orderId, outcome } = valid(mockCheckoutSchema.safeParse(body), 'Invalid request');
      if (!(await store.findByOrderId(orderId))) throw new BookingError('NOT_FOUND', 'This booking is no longer in the demo data. Please book again.', 404);
      const result = simulatePayment(orderId, outcome);
      if (!result.ok) await store.markPaymentFailed(orderId, result.reason, result.paymentId);
      return result;
    },
  ],
  ['POST', 'payments/verify', ({ store, body }) => verifyPayment(store, body)],

  // --------------------------------------------------- staff sign-in ----
  [
    'POST',
    'admin/login',
    async ({ store, body }) => {
      const { email, password } = body as { email?: unknown; password?: unknown };
      const result = await login(store, String(email ?? ''), String(password ?? ''));
      if (!result) throw new BookingError('BAD_LOGIN', 'Wrong email or password', 401);
      setSessionToken(result.token);
      return { user: result.user };
    },
  ],
  [
    'POST',
    'admin/logout',
    async ({ store }) => {
      await logout(store, sessionToken());
      setSessionToken(null);
      return { ok: true };
    },
  ],
  [
    'POST',
    'admin/me/password',
    async ({ store, body }) => {
      await changeOwnPassword(store, (await staff(store)).id, body);
      setSessionToken(null);
      return { ok: true };
    },
  ],

  // -------------------------------------------------------- bookings ----
  ['POST', 'admin/appointments', async ({ store, body }) => toAdminView(await createStaffBooking(store, body, (await staff(store, 'bookings.edit')).email))],
  [
    'PATCH',
    'admin/appointments/:id',
    async ({ store, body, id }) => {
      const who = await staff(store, 'bookings.edit');
      const patch = valid(appointmentPatchSchema.safeParse(body), 'Please check the highlighted fields');
      const found = await store.findById(id);
      if (!found) throw new BookingError('NOT_FOUND', 'Booking not found', 404);
      if (isLockedFor(who.role, found.status)) throw new BookingError('LOCKED', LOCKED_MESSAGE, 403);
      if (isFutureBooking(found, await clinicToday(store))) throw new BookingError('FUTURE_DATE', FUTURE_MESSAGE, 409);
      return toAdminView(await store.updateDetails(id, patch, who.email));
    },
  ],
  [
    'POST',
    'admin/appointments/:id/payment',
    async ({ store, body, id }) => {
      const who = await staff(store, 'bookings.edit');
      return toAdminView(await recordCentrePayment(store, id, body, who.email, new Date(), { allowFuture: paysAhead(who.role) }));
    },
  ],
  [
    'PUT',
    'admin/appointments/:id/prescription',
    async ({ store, body, id }) => {
      // Nurse's part (vitals, complaints, diagnosis) needs rx.vitals; the doctor's part needs rx.write.
      const part = (body as { part?: unknown } | null)?.part === 'vitals' ? 'vitals' : 'doctor';
      const who = await staff(store, part === 'vitals' ? 'rx.vitals' : 'rx.write');
      const by = { name: who.name, role: who.role };
      const input =
        part === 'vitals'
          ? { ...valid(rxVitalsSchema.safeParse({ ...(body as object), part })), recordedBy: by }
          : { ...valid(rxDoctorSchema.safeParse({ ...(body as object), part })), signedBy: by };
      const found = await store.findById(id);
      const today = await clinicToday(store);
      if (!found || !canSeeBooking(who.role, found, today)) throw new BookingError('NOT_FOUND', 'Booking not found', 404);
      if (isLockedFor(who.role, found.status)) throw new BookingError('LOCKED', LOCKED_MESSAGE, 403);
      if (isFutureBooking(found, today)) throw new BookingError('FUTURE_DATE', FUTURE_MESSAGE, 409);
      if (!canEditClinical(who.role, found.status)) throw new BookingError('NOT_CONFIRMED', CLINICAL_MESSAGE, 409);
      return toAdminView(await store.savePrescription(id, input, who.email));
    },
  ],

  // -------------------------------------------------------- schedule ----
  [
    'GET',
    'admin/slots',
    async ({ store, query }) => {
      await staff(store, 'bookings.view');
      const { date } = valid(availabilityQuerySchema.safeParse({ date: query.get('date') }), 'Invalid date');
      return staffDayAvailability(store, date);
    },
  ],
  [
    'POST',
    'admin/schedule',
    async ({ store, body }) => {
      await staff(store, 'schedule.edit');
      const e = toException(valid(exceptionSchema.safeParse(body)));
      await store.saveStaffException(e);
      return e;
    },
  ],
  [
    'DELETE',
    'admin/schedule',
    async ({ store, query }) => {
      await staff(store, 'schedule.edit');
      const date = query.get('date') ?? '';
      if (!isISODate(date)) throw new BookingError('VALIDATION', 'Invalid date', 422);
      await store.deleteStaffException(date);
      return { ok: true };
    },
  ],
  [
    'POST',
    'admin/schedule/slots',
    async ({ store, body }) => {
      await staff(store, 'schedule.edit');
      const b = valid(slotBlockSchema.safeParse(body), 'Choose a date and at least one time');
      for (const start of b.starts) await store.setSlotBlocked('STANDARD', b.date, start, b.blocked);
      return { ok: true };
    },
  ],
  [
    'POST',
    'admin/notices',
    async ({ store, body }) => {
      await staff(store, 'schedule.edit');
      const n = { id: randomId(), ...valid(noticeSchema.safeParse(body)), isActive: true, sortOrder: 0 };
      await store.saveStaffNotice(n);
      return n;
    },
  ],
  [
    'DELETE',
    'admin/notices',
    async ({ store, query }) => {
      await staff(store, 'schedule.edit');
      await store.deleteStaffNotice(query.get('id') ?? '');
      return { ok: true };
    },
  ],

  // -------------------------------------------------- staff accounts ----
  [
    'POST',
    'admin/users',
    async ({ store, body }) => {
      await staff(store, 'staff.manage');
      const { user, password } = await createStaffAccountWithPassword(store, body);
      return { user: safeUser(user), password };
    },
  ],
  ['PATCH', 'admin/users/:id', async ({ store, body, id }) => safeUser(await updateStaffAccount(store, id, body, (await staff(store, 'staff.manage')).id))],
  [
    'POST',
    'admin/users/:id/reset-password',
    async ({ store, id }) => {
      await staff(store, 'staff.manage');
      const { user, password } = await resetStaffPassword(store, id);
      return { user: safeUser(user), password };
    },
  ],
];

const table = routes.map(([method, path, handler]) => ({ method, handler, re: new RegExp(`^/api/${path.replace(':id', '([^/]+)')}$`) }));

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
const problem = (status: number, code: string, message: string, fields?: Record<string, string>) => json({ error: { code, message, fields } }, status);

export async function demoFetch(url: string, init: { method?: string; headers?: HeadersInit; body?: string } = {}): Promise<Response> {
  const method = init.method ?? 'GET';
  const { pathname, searchParams } = new URL(url, 'http://demo');
  for (const r of table) {
    const m = r.method === method && r.re.exec(pathname);
    if (!m) continue;
    try {
      const result = await r.handler({ store: await demoStore(), query: searchParams, body: init.body ? JSON.parse(init.body) : undefined, id: m[1] ?? '' });
      return json(result);
    } catch (err) {
      if (err instanceof BookingError) return problem(err.status, err.code, err.message, err.fields);
      console.error('[demo]', method, pathname, err);
      return problem(500, 'DEMO_ERROR', 'Something went wrong in the demo. Reload the page and try again.');
    } finally {
      if (method !== 'GET') await saveDemo();
    }
  }
  return problem(404, 'NOT_FOUND', 'Not found');
}
