import type {
  AdminRole,
  AdminSession,
  AdminUser,
  AppointmentRecord,
  AppointmentType,
  BookingStatus,
  ClinicSettings,
  Doctor,
  GalleryImage,
  PaymentRecord,
  PaymentStatus,
  RxPartInput,
  ScheduleException,
  Service,
  SlotPool,
  Testimonial,
} from '../domain';
import type { OccupancyMap } from '../booking/slots';
import type { NoticeRecord } from '../../data';

export interface ReserveInput {
  pool: SlotPool;
  date: string;
  startTime: string;
  endTime: string;
  /** Capacity from the rules; a staff override on the slot row wins. */
  defaultCapacity: number;
  /** Emergency only: max occupied across the whole day. */
  dailyCap?: number;
  appointment: Omit<AppointmentRecord, 'id' | 'payments' | 'createdAt' | 'updatedAt'>;
}

export type ReserveResult =
  | { ok: true; appointment: AppointmentRecord }
  | { ok: false; code: 'SLOT_FULL' | 'SLOT_UNAVAILABLE' | 'DUPLICATE'; message: string; existing?: AppointmentRecord };

export interface ConfirmPaymentInput {
  providerOrderId: string;
  providerPaymentId: string;
  amount?: number;
  now: Date;
  /** Rules capacity for the appointment's slot (used when a hold expired before payment landed). */
  defaultCapacity: (a: AppointmentRecord) => number;
}

export type ConfirmPaymentResult =
  | { outcome: 'CONFIRMED' | 'ALREADY_CONFIRMED'; appointment: AppointmentRecord }
  /** Paid after the hold expired and the slot was re-booked → refund needed. */
  | { outcome: 'LATE_REFUND_REQUIRED'; appointment: AppointmentRecord }
  | { outcome: 'NOT_FOUND' };

export interface AppointmentFilter {
  q?: string; // reference, patient name or phone
  status?: BookingStatus[];
  type?: AppointmentType;
  from?: string; // YYYY-MM-DD
  to?: string;
  paymentStatus?: PaymentStatus;
  limit?: number;
  cursor?: string;
}

/** Fields staff may edit on a booking. Undefined = leave as is; '' clears an optional field. */
export interface AppointmentPatch {
  patientName?: string;
  age?: number;
  gender?: PatientDetailsGender;
  contactNumber?: string;
  email?: string;
  reason?: string;
  staffNote?: string;
}
type PatientDetailsGender = NonNullable<AppointmentRecord['patient']['gender']>;

export interface ContactMessageInput {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  ipHash?: string;
}

/** A message sent from the contact form, as staff see it. */
export interface ContactMessage extends Omit<ContactMessageInput, 'ipHash'> {
  id: string;
  createdAt: string;
  handled?: boolean;
  handledBy?: string;
  handledAt?: string;
}

/** A slot staff have blocked by hand. */
export interface SlotBlock {
  start: string;
  disabled: boolean;
}

/**
 * Persistence port. `MongoStore` (MongoDB Atlas) and `MemoryStore` (no database: empty, for local use and tests)
 * implement it; the booking service and API never touch a DB directly.
 * Reservation and payment confirmation MUST be atomic per slot.
 */
export interface ClinicStore {
  readonly kind: 'memory' | 'mongo';

  getSettings(): Promise<ClinicSettings>;
  getDoctor(): Promise<Doctor>;
  listServices(opts?: { includeInactive?: boolean }): Promise<Service[]>;
  listTestimonials(opts?: { includeUnapproved?: boolean }): Promise<Testimonial[]>;
  listGallery(opts?: { includeInactive?: boolean }): Promise<GalleryImage[]>;

  /** Occupied counts per slot start for a date+pool. Expired holds do not count. */
  getOccupancy(date: string, pool: SlotPool, now: Date): Promise<OccupancyMap>;

  /** Lock the slot, re-check capacity, then create a PAYMENT_PENDING hold (or CONFIRMED when nothing is due). */
  reserve(input: ReserveInput, now: Date): Promise<ReserveResult>;
  findByIdempotencyKey(key: string): Promise<AppointmentRecord | null>;
  findByReference(reference: string): Promise<AppointmentRecord | null>;
  findByOrderId(orderId: string): Promise<AppointmentRecord | null>;
  addPayment(appointmentId: string, payment: Omit<PaymentRecord, 'id' | 'createdAt' | 'refundedAmount'>): Promise<PaymentRecord>;
  confirmPayment(input: ConfirmPaymentInput): Promise<ConfirmPaymentResult>;
  markPaymentFailed(providerOrderId: string, reason: string, providerPaymentId?: string): Promise<void>;
  /** Returns false when the event was already processed (webhook replay). */
  claimWebhookEvent(provider: string, eventId: string, type: string): Promise<boolean>;

  updateStatus(id: string, to: BookingStatus, actor: string, note?: string): Promise<AppointmentRecord>;
  listAppointments(filter: AppointmentFilter): Promise<{ items: AppointmentRecord[]; nextCursor?: string }>;

  createContactMessage(input: ContactMessageInput): Promise<{ id: string }>;
  listContactMessages(opts?: { limit?: number }): Promise<ContactMessage[]>;
  setContactMessageHandled(id: string, handled: boolean, actor: string): Promise<ContactMessage | null>;

  // --------------------------------------------------------- schedule ----
  /** Closed days / special hours added by staff (merged into getSettings().exceptions). */
  listStaffExceptions(): Promise<ScheduleException[]>;
  /** One entry per date: saving replaces any staff entry for that date. */
  saveStaffException(e: ScheduleException): Promise<void>;
  deleteStaffException(date: string): Promise<void>;
  /** Website notices added by staff (shown in the ticker before the built-in ones). */
  listStaffNotices(): Promise<NoticeRecord[]>;
  saveStaffNotice(n: NoticeRecord): Promise<void>;
  deleteStaffNotice(id: string): Promise<void>;
  listSlotBlocks(pool: SlotPool, date: string): Promise<SlotBlock[]>;
  setSlotBlocked(pool: SlotPool, date: string, start: string, disabled: boolean): Promise<void>;

  // ------------------------------------------------------------ staff ----
  findById(id: string): Promise<AppointmentRecord | null>;
  /** Edit patient details / notes. Records an EDIT event. */
  updateDetails(id: string, patch: AppointmentPatch, actor: string): Promise<AppointmentRecord>;
  /** Save one part of the prescription (nurse vitals or doctor). Records an EDIT event. */
  savePrescription(id: string, input: RxPartInput, actor: string): Promise<AppointmentRecord>;
  countAdmins(): Promise<number>;
  listAdmins(): Promise<AdminUser[]>;
  findAdminByEmail(email: string): Promise<AdminUser | null>;
  findAdminById(id: string): Promise<AdminUser | null>;
  createAdmin(input: { email: string; name: string; mobile?: string; role: AdminRole; passwordHash: string }): Promise<AdminUser>;
  updateAdmin(id: string, patch: Partial<Pick<AdminUser, 'name' | 'role' | 'passwordHash' | 'active' | 'lastLoginAt'>>): Promise<AdminUser>;

  createSession(session: AdminSession): Promise<void>;
  findSession(tokenHash: string, now: Date): Promise<AdminSession | null>;
  deleteSession(tokenHash: string): Promise<void>;
  deleteSessionsForUser(userId: string): Promise<void>;
}
