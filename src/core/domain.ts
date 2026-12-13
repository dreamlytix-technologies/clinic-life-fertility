/**
 * Store-agnostic domain types, safe to import from client components
 * (no server dependencies).
 * Money is integer paise. Times of day are "HH:mm" in the clinic timezone.
 */

/**
 * CONSULTATION is the only type the public booking API accepts. EMERGENCY stays
 * in the engine (its own time-boxed pool and status model, covered by tests) but
 * is switched off in this site's seed: urgent problems are sent to /urgent.
 */
export const APPOINTMENT_TYPES = ['CONSULTATION', 'EMERGENCY'] as const;
export type AppointmentType = (typeof APPOINTMENT_TYPES)[number];

export type SlotPool = 'STANDARD' | 'EMERGENCY';
export const poolFor = (type: AppointmentType): SlotPool => (type === 'EMERGENCY' ? 'EMERGENCY' : 'STANDARD');

/** Why the patient is coming. A fixed list, so no free-text medical history is needed. */
export const GENDERS = ['FEMALE', 'MALE', 'OTHER'] as const;
export type Gender = (typeof GENDERS)[number];
export const GENDER_LABELS: Record<Gender, string> = { FEMALE: 'Female', MALE: 'Male', OTHER: 'Other' };

export const VISIT_REASONS = ['GYNAE', 'FERTILITY', 'PREGNANCY', 'FOLLOW_UP', 'SECOND_OPINION'] as const;
export type VisitReason = (typeof VISIT_REASONS)[number];
export const VISIT_REASON_LABELS: Record<VisitReason, string> = {
  GYNAE: 'Gynae consultation',
  FERTILITY: 'Fertility consultation',
  PREGNANCY: 'Pregnancy check-up',
  FOLLOW_UP: 'Follow-up visit',
  SECOND_OPINION: 'Second opinion',
};

export const BOOKING_STATUSES = [
  'PENDING',
  'PAYMENT_PENDING',
  'CONFIRMED',
  'RESCHEDULED',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
  'REFUND_PENDING',
  'REFUNDED',
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const PAYMENT_STATUSES = ['PENDING', 'PROCESSING', 'PAID', 'FAILED', 'REFUNDED', 'PARTIALLY_PAID'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/** Statuses that occupy capacity in a slot (PAYMENT_PENDING only while its hold is live). */
export const OCCUPYING_STATUSES: readonly BookingStatus[] = ['CONFIRMED', 'RESCHEDULED', 'COMPLETED', 'NO_SHOW'];

export interface TimeRange {
  start: string; // HH:mm
  end: string; // HH:mm (exclusive)
}

/** One entry per weekday. Empty ranges = closed. */
export interface WeeklyHours {
  dayOfWeek: number; // 0 = Sunday
  ranges: TimeRange[];
}

export interface ScheduleException {
  date: string; // YYYY-MM-DD
  type: 'HOLIDAY' | 'SPECIAL_HOURS';
  label: string;
  ranges?: TimeRange[]; // for SPECIAL_HOURS
}

export interface BookingRules {
  consultationFee: number;
  /**
   * Consultation fee for particular weekdays (0 = Sunday … 6 = Saturday),
   * e.g. { 4: 71000 } → ₹710 on Thursdays. Other days use consultationFee.
   */
  consultationFeeByWeekday?: Partial<Record<number, number>>;
  emergencyFee: number;
  /** ADVANCE_PAYMENT_AMOUNT — configurable, never trusted from the client. */
  advancePayment: number;
  emergencyAdvancePayment: number;
  slotDurationMinutes: number;
  maxPerSlot: number;
  bookingWindowDays: number;
  minLeadMinutes: number;
  /** Online booking desk hours. null = accept bookings 24h. */
  deskHours: TimeRange | null;
  holdMinutes: number;
  referencePrefix: string;
}

export interface EmergencyConfig {
  enabled: boolean;
  daysOfWeek: number[];
  window: TimeRange;
  slotDurationMinutes: number;
  capacityPerSlot: number;
  maxPerDay: number;
  closedOnHolidays: boolean;
  notice?: string;
}

export interface PostalAddress {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface ClinicInfo {
  name: string;
  legalName?: string;
  tagline?: string;
  phone: string; // E.164 for tel: links
  phoneDisplay: string;
  emergencyPhone?: string;
  emergencyPhoneDisplay?: string;
  whatsapp?: string;
  email: string;
  address: PostalAddress;
  geo?: { lat: number; lng: number };
  mapsUrl?: string;
  mapEmbedUrl?: string;
  timezone: string;
  currency: string;
  locale: string;
  social?: Partial<Record<'instagram' | 'facebook' | 'youtube' | 'google', string>>;
}

export interface ClinicSettings {
  clinic: ClinicInfo;
  rules: BookingRules;
  weekly: WeeklyHours[];
  exceptions: ScheduleException[];
  emergency: EmergencyConfig;
}

export interface DoctorExperience {
  role: string;
  organisation: string;
  from: number;
  to?: number;
}

export interface Doctor {
  id: string;
  slug: string;
  honorific: string;
  name: string;
  photoUrl?: string;
  specialization: string;
  qualifications: string[];
  experienceSince: number;
  registrationNo?: string;
  shortBio: string;
  biography: string;
  approach: string;
  previousExperience: DoctorExperience[];
  languages: string[];
  memberships: string[];
}

export interface Service {
  slug: string;
  title: string;
  shortDescription: string;
  description: string;
  highlights: string[];
  icon: string;
  imageUrl?: string;
  /** Grouping shown on the treatments page: Fertility · Gynaecology · Pregnancy. */
  category?: string;
  appointmentType: AppointmentType;
  isActive: boolean;
  sortOrder: number;
}

export type TestimonialSource = 'GOOGLE' | 'FACEBOOK' | 'INSTAGRAM' | 'PRACTO' | 'JUSTDIAL' | 'IN_CLINIC' | 'OTHER';

/** Only real, consented reviews may ever be stored here. This site seeds none. */
export interface Testimonial {
  id: string;
  authorName: string;
  relation?: string;
  content: string;
  rating?: number;
  source: TestimonialSource;
  sourceUrl?: string;
  avatarUrl?: string;
  publishedAt: string; // ISO date
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  isActive: boolean;
  sortOrder: number;
}

export const GALLERY_CATEGORIES = ['CLINIC', 'CONSULTATION', 'PREGNANCY', 'LABORATORY', 'NEWBORN', 'EVENTS'] as const;
export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number];

export interface GalleryImage {
  id: string;
  src: string;
  alt: string;
  caption?: string;
  category: GalleryCategory;
  width: number;
  height: number;
  isActive: boolean;
  sortOrder: number;
}

/** Everything needed to boot a store (demo mode) or seed a database. */
export interface ClinicSeed {
  settings: ClinicSettings;
  doctor: Doctor;
  services: Service[];
  testimonials: Testimonial[];
  gallery: GalleryImage[];
}

// ------------------------------------------------------------ records ------

/**
 * Deliberately minimal because health data is sensitive: no date of birth,
 * address or medical history. Age is whole years.
 */
export interface PatientDetails {
  contactNumber: string;
  patientName: string;
  age: number;
  /** Optional only so records made before the field existed still load. */
  gender?: Gender;
  email?: string;
  /** Optional, for fertility consultations attended as a couple. */
  partnerName?: string;
}

export interface PaymentRecord {
  id: string;
  provider: string;
  providerOrderId: string;
  providerPaymentId?: string;
  /** UPI transaction number (UTR / reference) typed by the front desk for a UPI payment at the centre. */
  transactionNo?: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  failureReason?: string;
  refundedAmount: number;
  paidAt?: string;
  createdAt: string;
}

export interface AppointmentRecord {
  id: string;
  reference: string;
  accessTokenHash: string;
  type: AppointmentType;
  status: BookingStatus;
  doctorId: string;
  serviceSlug?: string;
  visitReason?: VisitReason;
  patient: PatientDetails;
  date: string; // YYYY-MM-DD clinic-local
  startTime: string; // HH:mm
  endTime: string;
  scheduledStart: string; // ISO
  scheduledEnd: string;
  /** Optional short note from the patient (max 300 characters). */
  reason?: string;
  holdExpiresAt?: string;
  consultationFee: number;
  advanceAmount: number;
  currency: string;
  idempotencyKey?: string;
  payments: PaymentRecord[];
  confirmedAt?: string;
  cancelledAt?: string;
  /** Internal note from staff (never shown to the patient). */
  staffNote?: string;
  /** Audit trail of staff actions (newest last). */
  history?: AppointmentEvent[];
  /** Written by the doctor at or after the visit. */
  prescription?: Prescription;
  createdAt: string;
  updatedAt: string;
}

export interface PrescriptionMedicine {
  /** e.g. "Tab. Folic acid 5 mg" */
  name: string;
  /** e.g. "1-0-1" (morning-noon-night) */
  dose?: string;
  /** e.g. "After food" */
  when?: string;
  /** e.g. "30 days" */
  duration?: string;
}

export interface Prescription {
  complaints?: string;
  /** Short vitals line, e.g. weight, BP, LMP. */
  vitals?: { weight?: string; bp?: string; lmp?: string };
  diagnosis?: string;
  medicines: PrescriptionMedicine[];
  /** Tests / scans advised. */
  tests?: string;
  advice?: string;
  /** YYYY-MM-DD */
  followUp?: string;
  /** Who wrote the doctor's part (set by the server from the signed-in account). */
  signedBy?: { name: string; role: AdminRole };
  /** Who recorded the nurse's part: vitals, complaints, diagnosis. */
  recordedBy?: { name: string; role: AdminRole };
  createdAt: string;
  updatedAt: string;
  updatedBy: string;
}

/** What staff send when saving a prescription (timestamps are added by the server). */
export type PrescriptionInput = Omit<Prescription, 'createdAt' | 'updatedAt' | 'updatedBy'>;

/**
 * A prescription is filled in two parts:
 * - "vitals" (nurse): weight, BP, LMP, complaints, diagnosis
 * - "doctor": medicines, tests, advice, follow-up
 * Each save sends one part; the other part is kept as it is.
 */
export type RxPart = 'vitals' | 'doctor';
export type RxPartInput =
  | { part: 'vitals'; complaints?: string; vitals?: Prescription['vitals']; diagnosis?: string; recordedBy?: Prescription['recordedBy'] }
  | { part: 'doctor'; medicines: PrescriptionMedicine[]; tests?: string; advice?: string; followUp?: string; signedBy?: Prescription['signedBy'] };

/** The doctor's part has been written (medicines, tests or advice). */
export const isPrescribed = (rx?: Pick<Prescription, 'medicines' | 'tests' | 'advice'>) => !!rx && (rx.medicines.length > 0 || !!rx.tests || !!rx.advice);

/** Money taken at the front desk is saved as a payment with this provider. */
export const CENTRE_PROVIDER = 'CENTRE';
/** How the front desk takes money: Cash or UPI (UPI needs the transaction number). */
export const PAY_MODES = ['CASH', 'UPI'] as const;
export type PayMode = (typeof PAY_MODES)[number];
/** Labels for every mode ever saved (Card is no longer offered but may be on older payments). */
export const PAY_MODE_LABELS: Record<string, string> = { CASH: 'Cash', UPI: 'UPI', CARD: 'Card' };
export const isCentrePayment = (p: { provider: string }) => p.provider === CENTRE_PROVIDER;
/** The online payments only (gateway), leaving out money taken at the centre. */
export const onlinePayments = <P extends { provider: string }>(a: { payments: readonly P[] }) => a.payments.filter((p) => !isCentrePayment(p));

/**
 * Booked offline (at the centre or by phone): no online payment was ever started,
 * so there is no transaction ID. The whole fee is paid at the centre.
 */
export const isOfflineBooking = (a: { payments: readonly { provider: string }[] }) => onlinePayments(a).length === 0;

type Money = { payments: readonly { provider: string; status: string; amount: number }[]; consultationFee: number };
/** Everything paid so far (online + at the centre). */
export const paidTotal = (a: Money) => a.payments.filter((p) => p.status === 'PAID').reduce((n, p) => n + p.amount, 0);
export const paidOnline = (a: Money) => a.payments.filter((p) => p.status === 'PAID' && !isCentrePayment(p)).reduce((n, p) => n + p.amount, 0);
export const paidAtCentre = (a: Money) => a.payments.filter((p) => p.status === 'PAID' && isCentrePayment(p)).reduce((n, p) => n + p.amount, 0);
/**
 * The amount shown on the slip: the fee in whole hundreds, leaving out the odd ₹10
 * (₹610 → ₹600, ₹710 → ₹700). Amounts are in paise.
 */
export const slipAmount = (feePaise: number) => Math.floor(feePaise / 10000) * 10000;

/** What is still to be paid at the centre. */
export const balanceDue = (a: Money) => Math.max(0, a.consultationFee - paidTotal(a));

/**
 * The status shown to staff. A Confirmed booking with money still due shows how it was booked:
 * - Online: the patient paid the registration amount online;
 * - Offline: booked at the front desk, nothing paid online.
 * Once the front desk takes the rest it shows Confirmed. (Stored status stays CONFIRMED throughout.)
 */
export const DISPLAY_EXTRA = ['ONLINE', 'OFFLINE'] as const;
export type DisplayStatus = BookingStatus | (typeof DISPLAY_EXTRA)[number];
export const displayStatus = (a: Money & { status: BookingStatus }): DisplayStatus =>
  a.status === 'CONFIRMED' && balanceDue(a) > 0 ? (paidOnline(a) > 0 ? 'ONLINE' : 'OFFLINE') : a.status;

/** The nurse's part has something in it. */
export const hasVitals = (rx?: Pick<Prescription, 'vitals' | 'complaints' | 'diagnosis'>) => !!rx && (!!rx.vitals || !!rx.complaints || !!rx.diagnosis);

export interface AppointmentEvent {
  at: string;
  /** Admin email, or "system". */
  actor: string;
  action: 'STATUS' | 'EDIT' | 'RESCHEDULE';
  note?: string;
}

// --------------------------------------------------------------- admin -----

export const ADMIN_ROLES = ['ADMIN', 'DOCTOR', 'JUNIOR_DOCTOR', 'STAFF'] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export interface AdminUser {
  id: string;
  email: string; // lower-case
  name: string;
  /** 10-digit mobile, optional. */
  mobile?: string;
  role: AdminRole;
  /** scrypt$<salt>$<hash> */
  passwordHash: string;
  active: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

export interface AdminSession {
  tokenHash: string;
  userId: string;
  expiresAt: string;
  createdAt: string;
}

/** What the public confirmation page is allowed to see (no phone, email or note). */
export interface PublicBooking {
  reference: string;
  type: AppointmentType;
  status: BookingStatus;
  patientName: string;
  patientAge: number;
  patientGender?: Gender;
  doctorName: string;
  visitReasonLabel?: string;
  serviceTitle?: string;
  date: string;
  startTime: string;
  endTime: string;
  scheduledStart: string;
  scheduledEnd: string;
  /** Only the online advance: the full consultation fee is never shown to patients. */
  advanceAmount: number;
  currency: string;
  payment: {
    status: PaymentStatus;
    transactionId?: string;
    paidAt?: string;
    amount: number;
  } | null;
  holdExpiresAt?: string;
  clinic: {
    name: string;
    phone: string;
    phoneDisplay: string;
    address: string;
    mapsUrl?: string;
  };
}

export const formatMoney = (paise: number, currency = 'INR', locale = 'en-IN') =>
  new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(paise / 100);

export const formatAddress = (a: PostalAddress) =>
  [a.line1, a.line2, `${a.city}, ${a.state} ${a.postalCode}`].filter(Boolean).join(', ');
