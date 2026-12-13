import { z } from 'zod';
import type { AppointmentRecord, BookingStatus, ScheduleException } from '../domain';
import { GENDER_LABELS, VISIT_REASON_LABELS, balanceDue, isCentrePayment, onlinePayments, paidAtCentre } from '../domain';
import { BOOKING_STATUS_LABELS } from '../booking/status';
import { isISODate, toMinutes } from '../booking/time';
import type { ClinicStore } from '../store/types';

/** Every booking between two dates (inclusive), all pages. */
export async function listRange(store: ClinicStore, from: string, to: string, max = 5000): Promise<AppointmentRecord[]> {
  const out: AppointmentRecord[] = [];
  let cursor: string | undefined;
  do {
    const page = await store.listAppointments({ from, to, limit: 200, cursor });
    out.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor && out.length < max);
  return out;
}

/** Money actually received online for a booking (paid minus refunded). Money taken at the centre is not counted here. */
export const paidOnline = (a: AppointmentRecord) =>
  a.payments.filter((p) => !isCentrePayment(p) && (p.status === 'PAID' || p.status === 'REFUNDED')).reduce((n, p) => n + p.amount - (p.refundedAmount ?? 0), 0);

const VISITED: BookingStatus[] = ['COMPLETED'];
const BOOKED: BookingStatus[] = ['CONFIRMED', 'RESCHEDULED', 'COMPLETED', 'NO_SHOW'];

export interface RangeSummary {
  bookings: number;
  seen: number;
  upcoming: number;
  cancelled: number;
  noShow: number;
  /** Paise received online (registration fees). */
  online: number;
  /** Paise due at the centre for visits that happened (fee − paid online). */
  atCentre: number;
  byStatus: Partial<Record<BookingStatus, number>>;
}

export function summarise(items: AppointmentRecord[]): RangeSummary {
  const byStatus: Partial<Record<BookingStatus, number>> = {};
  for (const a of items) byStatus[a.status] = (byStatus[a.status] ?? 0) + 1;
  const n = (s: BookingStatus[]) => items.filter((a) => s.includes(a.status)).length;
  return {
    bookings: n(BOOKED),
    seen: n(VISITED),
    upcoming: n(['CONFIRMED', 'RESCHEDULED']),
    cancelled: n(['CANCELLED', 'REFUND_PENDING', 'REFUNDED']),
    noShow: n(['NO_SHOW']),
    online: items.reduce((sum, a) => sum + paidOnline(a), 0),
    atCentre: items.filter((a) => VISITED.includes(a.status)).reduce((sum, a) => sum + Math.max(0, a.consultationFee - paidOnline(a)), 0),
    byStatus,
  };
}

const rupees = (paise: number) => (paise / 100).toFixed(2);
const cell = (v: unknown) => {
  const s = v == null ? '' : String(v);
  // Quote, and stop spreadsheet formula injection.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

/** CSV for Excel / Google Sheets (UTF-8 with BOM so ₹ and Bengali names show correctly). */
export function bookingsCsv(items: AppointmentRecord[]): string {
  const head = [
    'Booking ID', 'Date', 'Time', 'Status', 'Patient', 'Age', 'Gender', 'Mobile', 'Email', 'Visit',
    'Fee (₹)', 'Paid online (₹)', 'Paid at centre (₹)', 'Due at centre (₹)', 'Transaction ID', 'Booked at', 'Staff note',
  ];
  const rows = items.map((a) => {
    const paid = paidOnline(a);
    const online = onlinePayments(a);
    const pay = online.find((p) => p.status === 'PAID') ?? online.at(-1);
    return [
      a.reference, a.date, a.startTime, BOOKING_STATUS_LABELS[a.status], a.patient.patientName, a.patient.age,
      a.patient.gender ? GENDER_LABELS[a.patient.gender] : '', a.patient.contactNumber, a.patient.email ?? '',
      a.visitReason ? VISIT_REASON_LABELS[a.visitReason] : '', rupees(a.consultationFee), rupees(paid), rupees(paidAtCentre(a)), rupees(balanceDue(a)),
      pay ? (pay.providerPaymentId ?? '') : 'Offline', a.createdAt, a.staffNote ?? '',
    ];
  });
  return '﻿' + [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

// ------------------------------------------------------------- schedule ----
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM');

export const exceptionSchema = z
  .object({
    date: z.string().refine(isISODate, 'Choose a date'),
    type: z.enum(['HOLIDAY', 'SPECIAL_HOURS']),
    label: z.string().trim().min(2, 'Add a short reason').max(60),
    start: hhmm.optional(),
    end: hhmm.optional(),
  })
  .refine((v) => v.type === 'HOLIDAY' || (v.start && v.end && toMinutes(v.end) > toMinutes(v.start)), {
    message: 'Closing time must be after opening time',
    path: ['end'],
  });

export function toException(v: z.output<typeof exceptionSchema>): ScheduleException {
  return v.type === 'HOLIDAY'
    ? { date: v.date, type: 'HOLIDAY', label: v.label }
    : { date: v.date, type: 'SPECIAL_HOURS', label: v.label, ranges: [{ start: v.start!, end: v.end! }] };
}

export const slotBlockSchema = z.object({
  date: z.string().refine(isISODate, 'Choose a date'),
  starts: z.array(hhmm).min(1).max(300),
  blocked: z.boolean(),
});

/** Website notice added from the Schedule page. */
export const noticeSchema = z
  .object({
    message: z.string().trim().min(5, 'Write the notice (at least 5 characters)').max(120, 'Keep it under 120 characters'),
    tone: z.enum(['info', 'alert', 'celebrate']).default('info'),
    startsOn: z.string().refine(isISODate, 'Choose a start date'),
    endsOn: z
      .string()
      .optional()
      .transform((d) => d || undefined)
      .refine((d) => d === undefined || isISODate(d), 'Choose a valid end date'),
  })
  .refine((v) => !v.endsOn || v.endsOn >= v.startsOn, { message: 'The end date must be on or after the start date', path: ['endsOn'] });
