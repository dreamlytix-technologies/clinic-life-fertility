import { bookableDates, computeDayAvailability } from '@/core/booking/slots';
import { zonedParts } from '@/core/booking/time';
import { demoStore } from './store';

/** First bookable consultation time in the booking window, e.g. "Today, 11:20 AM". */
export async function nextFreeTime(): Promise<string | null> {
  const store = await demoStore();
  const settings = await store.getSettings();
  const now = new Date();
  const today = zonedParts(now, settings.clinic.timezone).date;
  for (const d of bookableDates(settings, 'CONSULTATION', now).filter((x) => x.open)) {
    const occupancy = await store.getOccupancy(d.date, 'STANDARD', now);
    const day = computeDayAvailability({ date: d.date, type: 'CONSULTATION', settings, occupancy, now });
    const first = day.slots.find((s) => s.status === 'AVAILABLE' || s.status === 'LIMITED');
    if (first) return `${d.date === today ? 'Today' : d.label}, ${first.label}`;
  }
  return null;
}
