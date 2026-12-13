import type { AppointmentRecord, BookingStatus, PrescriptionInput, RxPartInput, ScheduleException, SlotPool } from '../domain';
import { hasVitals, isPrescribed, OCCUPYING_STATUSES } from '../domain';
import { canTransition } from '../booking/status';
import type { AppointmentPatch } from './types';

/** Does this booking hold its slot right now? (Expired payment holds do not.) */
export const occupies = (a: Pick<AppointmentRecord, 'status' | 'holdExpiresAt'>, now: Date) =>
  OCCUPYING_STATUSES.includes(a.status) ||
  (a.status === 'PAYMENT_PENDING' && !!a.holdExpiresAt && new Date(a.holdExpiresAt) > now);

export const poolOf = (a: Pick<AppointmentRecord, 'type'>): SlotPool => (a.type === 'EMERGENCY' ? 'EMERGENCY' : 'STANDARD');

const LABELS: Record<keyof AppointmentPatch, string> = {
  patientName: 'name',
  age: 'age',
  gender: 'gender',
  contactNumber: 'mobile',
  email: 'email',
  reason: 'patient note',
  staffNote: 'staff note',
};

/** Apply a staff edit to a copy of the record and append an EDIT event. Returns null if nothing changed. */
export function applyPatch(a: AppointmentRecord, patch: AppointmentPatch, actor: string, now: Date): AppointmentRecord | null {
  const next: AppointmentRecord = structuredClone(a);
  const changed: string[] = [];
  const opt = (v: string | undefined) => (v === '' ? undefined : v);

  const set = <K extends keyof AppointmentPatch>(k: K, apply: () => boolean) => {
    if (patch[k] !== undefined && apply()) changed.push(LABELS[k]);
  };
  set('patientName', () => next.patient.patientName !== patch.patientName && ((next.patient.patientName = patch.patientName!), true));
  set('age', () => next.patient.age !== patch.age && ((next.patient.age = patch.age!), true));
  set('gender', () => next.patient.gender !== patch.gender && ((next.patient.gender = patch.gender), true));
  set('contactNumber', () => next.patient.contactNumber !== patch.contactNumber && ((next.patient.contactNumber = patch.contactNumber!), true));
  set('email', () => next.patient.email !== opt(patch.email) && ((next.patient.email = opt(patch.email)), true));
  set('reason', () => next.reason !== opt(patch.reason) && ((next.reason = opt(patch.reason)), true));
  set('staffNote', () => next.staffNote !== opt(patch.staffNote) && ((next.staffNote = opt(patch.staffNote)), true));

  if (!changed.length) return null;
  const at = now.toISOString();
  next.updatedAt = at;
  next.history = [...(next.history ?? []), { at, actor, action: 'EDIT', note: `Changed ${changed.join(', ')}` }];
  return next;
}

/** Append a STATUS event to a copy of the record. */
export function applyStatus(a: AppointmentRecord, to: BookingStatus, actor: string, now: Date, note?: string): AppointmentRecord {
  const next: AppointmentRecord = structuredClone(a);
  const at = now.toISOString();
  const from = a.status;
  next.status = to;
  next.updatedAt = at;
  if (to === 'CANCELLED') next.cancelledAt = at;
  if (to === 'CONFIRMED') next.confirmedAt ??= at;
  next.history = [...(next.history ?? []), { at, actor, action: 'STATUS', note: `${from} → ${to}${note ? ` · ${note}` : ''}` }];
  return next;
}

/** Code-defined exceptions + staff-added ones (staff entry wins for the same date). */
export function mergeExceptions(base: ScheduleException[], staff: ScheduleException[]): ScheduleException[] {
  const dates = new Set(staff.map((e) => e.date));
  return [...base.filter((e) => !dates.has(e.date)), ...staff].sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Save one part of the prescription (nurse's vitals, or the doctor's part) on a copy of the record,
 * keeping the other part as it is, and append an EDIT event.
 */
export function applyPrescription(a: AppointmentRecord, input: RxPartInput, actor: string, now: Date): AppointmentRecord {
  const next: AppointmentRecord = structuredClone(a);
  const at = now.toISOString();
  const prev = a.prescription;
  const base: PrescriptionInput = prev ? structuredClone(prev) : { medicines: [] };
  const i = structuredClone(input);
  const part = i.part;
  // Each part owns its fields: every one is set (a field left out is cleared), the other part is kept.
  const merged: PrescriptionInput =
    i.part === 'vitals'
      ? { ...base, vitals: i.vitals, complaints: i.complaints, diagnosis: i.diagnosis, recordedBy: i.recordedBy ?? base.recordedBy }
      : { ...base, medicines: i.medicines, tests: i.tests, advice: i.advice, followUp: i.followUp, signedBy: i.signedBy ?? base.signedBy };

  next.prescription = { ...merged, createdAt: prev?.createdAt ?? at, updatedAt: at, updatedBy: actor };
  next.updatedAt = at;
  const note =
    part === 'vitals' ? (hasVitals(prev) ? 'Vitals updated' : 'Vitals recorded') : isPrescribed(prev) ? 'Prescription updated' : 'Prescription written';
  next.history = [...(next.history ?? []), { at, actor, action: 'EDIT', note }];

  // The doctor's prescription means the patient was seen: Confirmed / Rescheduled → Completed.
  const done = part === 'doctor' && isPrescribed(merged) && canTransition(next.status, 'COMPLETED');
  return done ? applyStatus(next, 'COMPLETED', actor, now, 'Prescription written') : next;
}
