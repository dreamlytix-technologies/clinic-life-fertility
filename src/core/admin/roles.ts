import type { AdminRole, AppointmentRecord, BookingStatus } from '../domain';
import { balanceDue, isPrescribed } from '../domain';

/**
 * What each staff role may do. Checked on every page and every save; the menu
 * only hides what a role cannot open.
 */
export const PERMISSIONS = [
  'bookings.view', // see appointments
  'slip.print', // print the booking slip
  'bookings.edit', // edit patient details, move, change status
  'rx.view', // read prescriptions
  'rx.print', // print prescriptions (not Jr. Doctor)
  'rx.vitals', // nurse's part: weight, BP, LMP, complaints, diagnosis
  'rx.write', // doctor's part: medicines, tests, advice, follow-up
  'payments.view', // payments & reports, CSV export, money on the dashboard (Admin only)
  'schedule.edit', // closed days, special hours, blocked times (Admin only)
  'staff.manage', // staff accounts
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_PERMISSIONS: Record<AdminRole, readonly Permission[]> = {
  ADMIN: PERMISSIONS,
  DOCTOR: ['bookings.view', 'rx.view', 'rx.print', 'rx.vitals', 'rx.write'],
  JUNIOR_DOCTOR: ['bookings.view', 'rx.view', 'rx.vitals'],
  STAFF: ['bookings.view', 'bookings.edit', 'slip.print', 'rx.view', 'rx.print'],
};

export const ROLE_LABELS: Record<AdminRole, string> = {
  ADMIN: 'Admin',
  DOCTOR: 'Doctor',
  JUNIOR_DOCTOR: 'Jr. Doctor',
  STAFF: 'Front desk',
};

/** One line per role, shown on the staff page. */
export const ROLE_SUMMARY: Record<AdminRole, string> = {
  ADMIN: 'Everything, including payments, reports and staff accounts',
  DOCTOR: 'Confirmed and completed visits up to today (view only), vitals and prescriptions',
  JUNIOR_DOCTOR: 'Confirmed and completed visits up to today (view only), and vitals & notes (weight, BP, LMP, complaints, diagnosis)',
  STAFF: 'Bookings, payments at the centre and printing (slips and prescriptions)',
};

export const can = (role: AdminRole | undefined, p: Permission) => !!role && (ROLE_PERMISSIONS[role] ?? []).includes(p);

/** Roles that were merged away: "Accounts" → Front desk, "Nurse" → Jr. Doctor. */
export const normalizeRole = (role: string): AdminRole =>
  role === 'ACCOUNTS' ? 'STAFF' : role === 'NURSE' ? 'JUNIOR_DOCTOR' : (role as AdminRole);

/**
 * Doctors and nurses only see bookings that are confirmed or completed — never
 * pending, rescheduled, cancelled / no-show or refunded ones.
 * null = every status.
 */
const CLINICAL_STATUSES: BookingStatus[] = ['CONFIRMED', 'COMPLETED'];
export const visibleStatuses = (role: AdminRole | undefined): BookingStatus[] | null =>
  role === 'DOCTOR' || role === 'JUNIOR_DOCTOR' ? CLINICAL_STATUSES : null;
export const canSeeStatus = (role: AdminRole | undefined, status: BookingStatus) => {
  const v = visibleStatuses(role);
  return !v || v.includes(status);
};
/** Narrow a status filter to what the role may see. [] from the caller means "any"; null back means "nothing". */
export const limitStatuses = (role: AdminRole | undefined, wanted: BookingStatus[]): BookingStatus[] | null => {
  const v = visibleStatuses(role);
  if (!v) return wanted;
  const out = wanted.length ? wanted.filter((s) => v.includes(s)) : v;
  return out.length ? out : null;
};

/** Once a visit is Completed it is locked: only Admin may change anything on it (status, details, vitals, Rx, date). */
export const isLockedFor = (role: AdminRole | undefined, status: BookingStatus) => status === 'COMPLETED' && role !== 'ADMIN';
export const LOCKED_MESSAGE = 'This visit is completed. Only an admin can change it.';

/**
 * A booking on a future date is read-only for everyone (Admin too): no payment, slip, status, details or Rx.
 * The only thing allowed on a future date is booking a free slot ("Add appointment").
 */
export const isFutureBooking = (a: { date: string }, today: string) => a.date > today;
/**
 * The one exception to the future-date lock: Admin may take the payment (and then print the slip)
 * for an Online / Offline booking ahead of the visit day. Rx, vitals, status and details stay locked.
 */
export const paysAhead = (role: AdminRole | undefined) => role === 'ADMIN';
/**
 * May this role print the patient slip for this booking?
 * Only for an active (Confirmed) booking that is fully paid, not on a future date and not yet prescribed.
 * Never for cancelled, no-show, pending, refunded or completed bookings.
 */
export const canPrintSlip = (role: AdminRole | undefined, a: AppointmentRecord, today: string) =>
  can(role, 'slip.print') &&
  (!isFutureBooking(a, today) || paysAhead(role)) &&
  isActiveBooking(a.status) &&
  balanceDue(a) <= 0 &&
  !isPrescribed(a.prescription);

/** A booking the visit can still happen on: Confirmed (or an old Rescheduled one). */
export const isActiveBooking = (status: BookingStatus) => status === 'CONFIRMED' || status === 'RESCHEDULED';

export const FUTURE_MESSAGE = 'This booking is on a future date. Nothing can be done on it until the day of the visit.';
/** Vitals and the prescription are added while the visit is Confirmed; after Completed only Admin may correct them. */
export const canEditClinical = (role: AdminRole | undefined, status: BookingStatus) =>
  status === 'CONFIRMED' || (status === 'COMPLETED' && role === 'ADMIN');
export const CLINICAL_MESSAGE = 'Vitals and prescriptions can be added only while the visit is Confirmed.';

/** Doctor / Jr. Doctor do not see bookings on future dates (today and earlier only). */
export const seesFutureDates = (role: AdminRole | undefined) => visibleStatuses(role) === null;
export const canSeeBooking = (role: AdminRole | undefined, a: { status: BookingStatus; date: string }, today: string) =>
  canSeeStatus(role, a.status) && (seesFutureDates(role) || a.date <= today);
/** Completed is set only by the doctor's prescription, never by hand. */
export const COMPLETED_BY_RX_MESSAGE = 'A visit becomes Completed only when the doctor writes the prescription.';
