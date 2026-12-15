/**
 * Made-up bookings and staff for the demo.
 * Every patient here is invented. Dates are relative to today, so the panel always looks current.
 */
import type { AdminRole, AppointmentRecord, BookingStatus, ClinicSeed, Gender, PaymentRecord, Prescription, VisitReason } from '../domain';
import { CENTRE_PROVIDER } from '../domain';
import { DEMO_PASSWORD_MARK } from '../admin/auth';
import { consultationFeeOn } from '../booking/pricing';
import { addDaysISO, fromMinutes, toMinutes, weekdayOf, zonedParts, zonedToUtc } from '../booking/time';
import { generateAccessToken, generateReference, randomId } from '../ids';
import { MemoryStore } from './memory';

const PAST_DAYS = 30;
/** Extra bookings, spread evenly over the open days from the 1st of this month to `EXTRA_DAYS_AHEAD` days from today. */
const EXTRA_BOOKINGS = 100;
const EXTRA_DAYS_AHEAD = 7;

const PATIENTS: [name: string, age: number, reason: VisitReason, gender?: Gender][] = [
  ['Ananya Sarkar', 29, 'FERTILITY'],
  ['Rina Mondal', 34, 'GYNAE'],
  ['Sharmila Khatun', 26, 'PREGNANCY'],
  ['Priya Ghosh', 31, 'FERTILITY'],
  ['Moumita Das', 38, 'SECOND_OPINION'],
  ['Nasrin Begum', 24, 'PREGNANCY'],
  ['Sutapa Roy', 45, 'GYNAE'],
  ['Arijit Saha', 36, 'FERTILITY', 'MALE'],
  ['Kakali Barman', 28, 'PREGNANCY'],
  ['Tanushree Pal', 33, 'FERTILITY'],
  ['Rehana Parvin', 41, 'GYNAE'],
  ['Debjani Chowdhury', 30, 'PREGNANCY'],
  ['Soma Haldar', 37, 'FERTILITY'],
  ['Ishita Sen', 23, 'GYNAE'],
  ['Payel Dutta', 27, 'PREGNANCY'],
  ['Sabina Yasmin', 32, 'FERTILITY'],
  ['Mitali Biswas', 43, 'GYNAE'],
  ['Subhajit Kundu', 35, 'FERTILITY', 'MALE'],
  ['Ruksana Bibi', 25, 'PREGNANCY'],
  ['Barnali Majumdar', 39, 'SECOND_OPINION'],
  ['Poulami Nandi', 30, 'FERTILITY'],
  ['Jharna Mahato', 48, 'GYNAE'],
  ['Susmita Paul', 26, 'PREGNANCY'],
  ['Farida Sultana', 35, 'FERTILITY'],
  ['Madhumita Bose', 40, 'GYNAE'],
  ['Tumpa Rajbanshi', 22, 'PREGNANCY'],
  ['Imran Hossain', 38, 'FERTILITY', 'MALE'],
  ['Chandana Saha', 51, 'GYNAE'],
  ['Lipika Mitra', 29, 'PREGNANCY'],
  ['Aparna Sinha', 36, 'SECOND_OPINION'],
];

const RX: Record<VisitReason, { complaints: string; diagnosis: string; medicine: string; tests: string; advice: string }> = {
  GYNAE: { complaints: 'Irregular cycles', diagnosis: 'Sample diagnosis: menstrual irregularity', medicine: 'Sample medicine A', tests: 'USG pelvis', advice: 'Keep a cycle diary' },
  FERTILITY: { complaints: 'Trying to conceive for 2 years', diagnosis: 'Sample diagnosis: fertility evaluation', medicine: 'Sample medicine B', tests: 'Hormone profile, semen analysis', advice: 'Both partners to attend the next visit' },
  PREGNANCY: { complaints: 'Routine check-up', diagnosis: 'Sample diagnosis: normal pregnancy', medicine: 'Sample medicine C', tests: 'CBC, blood sugar', advice: 'Regular meals, rest and fluids' },
  FOLLOW_UP: { complaints: 'Review of reports', diagnosis: 'Sample diagnosis: improving', medicine: 'Sample medicine A', tests: '', advice: 'Continue the same plan' },
  SECOND_OPINION: { complaints: 'Second opinion on earlier advice', diagnosis: 'Sample diagnosis: under review', medicine: 'Sample medicine B', tests: 'Bring earlier reports', advice: 'Discuss options at the next visit' },
};

function sampleAppointments({ settings, doctor }: ClinicSeed, now: Date): AppointmentRecord[] {
  const { rules, clinic } = settings;
  const tz = clinic.timezone;
  const today = zonedParts(now, tz).date;
  const out: AppointmentRecord[] = [];
  let n = 0;

  const days = [];
  for (let offset = -PAST_DAYS; offset <= Math.max(rules.bookingWindowDays, EXTRA_DAYS_AHEAD); offset++) {
    const date = addDaysISO(today, offset);
    const special = settings.exceptions.find((e) => e.date === date);
    const open = special ? (special.ranges ?? [])[0] : settings.weekly.find((w) => w.dayOfWeek === weekdayOf(date))?.ranges[0];
    if (open) days.push({ offset, date, open, extra: date >= `${today.slice(0, 7)}-01` && offset <= EXTRA_DAYS_AHEAD });
  }
  const extraDays = days.filter((d) => d.extra).length;
  let extraDay = 0;

  for (const { offset, date, open, extra } of days) {
    const fits = (start: number) => start + rules.slotDurationMinutes <= toMinutes(open.end);
    const count = offset > rules.bookingWindowDays ? 0 : offset === 0 ? 10 : offset > 0 ? 4 : 5 + (n % 4);
    const starts = Array.from({ length: count }, (_, i) => toMinutes(open.start) + i * 20).filter(fits);
    if (extra) {
      const share = Math.floor(((extraDay + 1) * EXTRA_BOOKINGS) / extraDays) - Math.floor((extraDay * EXTRA_BOOKINGS) / extraDays);
      extraDay++;
      // At :05, :15, :25 … so they never share a slot with the bookings above (:00, :20, :40).
      starts.push(...Array.from({ length: share }, (_, i) => toMinutes(open.start) + 5 + i * 10).filter(fits));
    }
    for (const start of starts) {
      const [patientName, age, firstReason, gender = 'FEMALE'] = PATIENTS[n % PATIENTS.length]!;
      const visitReason = n >= PATIENTS.length && n % 3 === 0 ? 'FOLLOW_UP' : firstReason;
      const startsAt = zonedToUtc(date, fromMinutes(start), tz);
      const past = startsAt < now;
      const status: BookingStatus = n % 13 === 5 ? 'CANCELLED' : past && n % 11 === 7 ? 'NO_SHOW' : past ? 'COMPLETED' : 'CONFIRMED';
      const offline = n % 4 === 2;

      // Booked the day before (never in the future), paid at the centre just before the visit.
      const bookedAt = new Date(Math.min(startsAt.getTime() - 86_400_000, now.getTime() - 3_600_000)).toISOString();
      const visitAt = startsAt.toISOString();
      const fee = consultationFeeOn(rules, date);
      const advance = offline ? 0 : Math.min(rules.advancePayment, fee);
      const payments: PaymentRecord[] = [];
      const pay = (p: Pick<PaymentRecord, 'provider' | 'providerOrderId' | 'providerPaymentId' | 'transactionNo' | 'amount'>, at: string) =>
        payments.push({ ...p, id: randomId(), currency: clinic.currency, status: 'PAID', refundedAmount: 0, paidAt: at, createdAt: at });
      if (advance > 0) pay({ provider: 'mock', providerOrderId: `order_sample_${n}`, providerPaymentId: `pay_sample_${n}`, amount: advance }, bookedAt);
      if (status === 'COMPLETED' && fee > advance) {
        const upi = n % 2 === 0;
        pay(
          { provider: CENTRE_PROVIDER, providerOrderId: `CENTRE-SAMPLE${n}`, providerPaymentId: upi ? 'UPI' : 'CASH', transactionNo: upi ? `SAMPLE${100000 + n}` : undefined, amount: fee - advance },
          visitAt,
        );
      }

      const rx = RX[visitReason];
      const prescription: Prescription | undefined =
        status === 'COMPLETED'
          ? {
              vitals: { weight: `${50 + (n % 18)} kg`, bp: `${110 + (n % 15)}/${70 + (n % 10)}` },
              complaints: rx.complaints,
              diagnosis: rx.diagnosis,
              medicines: [{ name: rx.medicine, dose: '1-0-1', when: 'After food', duration: '30 days' }],
              tests: rx.tests || undefined,
              advice: rx.advice,
              followUp: addDaysISO(date, 28),
              recordedBy: { name: 'Sample Jr. Doctor', role: 'JUNIOR_DOCTOR' },
              signedBy: { name: `${doctor.honorific} ${doctor.name}`, role: 'DOCTOR' },
              createdAt: visitAt,
              updatedAt: visitAt,
              updatedBy: 'sample',
            }
          : undefined;

      out.push({
        id: randomId(),
        reference: generateReference(rules.referencePrefix, date),
        accessToken: generateAccessToken(),
        type: 'CONSULTATION',
        status,
        doctorId: doctor.id,
        visitReason,
        patient: { patientName, age, gender, contactNumber: `90000000${String(n % PATIENTS.length).padStart(2, '0')}` },
        date,
        startTime: fromMinutes(start),
        endTime: fromMinutes(start + rules.slotDurationMinutes),
        scheduledStart: visitAt,
        scheduledEnd: new Date(startsAt.getTime() + rules.slotDurationMinutes * 60_000).toISOString(),
        consultationFee: fee,
        advanceAmount: advance,
        currency: clinic.currency,
        payments,
        confirmedAt: bookedAt,
        cancelledAt: status === 'CANCELLED' ? bookedAt : undefined,
        staffNote: 'Sample booking',
        prescription,
        createdAt: bookedAt,
        updatedAt: past ? visitAt : bookedAt,
      });
      n++;
    }
  }
  return out;
}

/** One account per role. The sign-in page lists them; they all use DEMO_PASSWORD. */
export const SAMPLE_STAFF: { email: string; name: string; role: AdminRole }[] = [
  { email: 'admin@sample.test', name: 'Admin (demo)', role: 'ADMIN' },
  { email: 'doctor@sample.test', name: 'Doctor (demo)', role: 'DOCTOR' },
  { email: 'junior@sample.test', name: 'Jr. Doctor (demo)', role: 'JUNIOR_DOCTOR' },
  { email: 'desk@sample.test', name: 'Front desk (demo)', role: 'STAFF' },
];

/** An in-memory store filled with sample bookings, plus one login per staff role. */
export async function createSampleStore(seed: ClinicSeed, now = new Date()): Promise<MemoryStore> {
  const store = new MemoryStore(seed, sampleAppointments(seed, now));

  for (const s of SAMPLE_STAFF) await store.createAdmin({ ...s, passwordHash: DEMO_PASSWORD_MARK });
  return store;
}
