import type { AppointmentRecord, Prescription, VisitReason, BookingStatus } from '../domain';
import type { ClinicStore } from '../store/types';

/** Last 10 digits of a mobile number. */
export const mobileKey = (phone: string) => phone.replace(/\D/g, '').slice(-10);

/** "Mrs. Rita  Sen" → "rita sen" */
export const nameKey = (name: string) =>
  name
    .toLowerCase()
    .replace(/\b(mrs|mr|ms|miss|dr|smt|sri|shri)\b\.?/g, ' ')
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Same patient = same mobile AND the same person by name. Families often share one phone,
 * so a different first name on the same number is treated as a different patient.
 * Names match when equal, when one contains the other ("Rita" / "Rita Sen"), or when the first names match.
 */
export function samePatient(a: Pick<AppointmentRecord, 'patient'>, b: Pick<AppointmentRecord, 'patient'>): boolean {
  if (mobileKey(a.patient.contactNumber) !== mobileKey(b.patient.contactNumber)) return false;
  const x = nameKey(a.patient.patientName);
  const y = nameKey(b.patient.patientName);
  if (!x || !y) return false;
  if (x === y || x.includes(y) || y.includes(x)) return true;
  return x.split(' ')[0] === y.split(' ')[0];
}

export interface PreviousVisit {
  id: string;
  reference: string;
  date: string;
  startTime: string;
  status: BookingStatus;
  visitReason?: VisitReason;
  prescription?: Omit<Prescription, 'updatedBy'>;
}

const MAX_SCAN = 600;

/**
 * Earlier visits of this booking's patient (same mobile + name), newest first.
 * Only bookings before this one are returned; later ones are not history yet.
 */
export async function previousVisits(store: ClinicStore, a: AppointmentRecord, limit = 20): Promise<PreviousVisit[]> {
  const phone = mobileKey(a.patient.contactNumber);
  if (phone.length !== 10) return [];
  const found: AppointmentRecord[] = [];
  let cursor: string | undefined;
  do {
    const page = await store.listAppointments({ q: phone, limit: 200, cursor });
    found.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor && found.length < MAX_SCAN);

  return found
    .filter((v) => v.id !== a.id && v.scheduledStart < a.scheduledStart && samePatient(v, a))
    .sort((x, y) => y.scheduledStart.localeCompare(x.scheduledStart))
    .slice(0, limit)
    .map((v) => {
      let prescription: PreviousVisit['prescription'];
      if (v.prescription) {
        const { updatedBy: _hidden, ...rest } = v.prescription;
        prescription = rest;
      }
      return { id: v.id, reference: v.reference, date: v.date, startTime: v.startTime, status: v.status, visitReason: v.visitReason, prescription };
    });
}
