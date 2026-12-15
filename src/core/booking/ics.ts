import type { PublicBooking } from '../domain';
import { APPOINTMENT_TYPE_LABELS } from './pricing';

const stamp = (iso: string) => iso.replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** Google Calendar template link (no file download needed on mobile). */
export function googleCalendarUrl(b: PublicBooking) {
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${b.visitReasonLabel ?? APPOINTMENT_TYPE_LABELS[b.type]} — ${b.doctorName}`,
    dates: `${stamp(b.scheduledStart)}/${stamp(b.scheduledEnd)}`,
    details: `Booking ID ${b.reference} with ${b.doctorName}`,
    location: `${b.clinic.name}, ${b.clinic.address}`,
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}
