'use client';
import { quote } from '@/core/booking/pricing';
import { bookableDates } from '@/core/booking/slots';
import { VISIT_REASONS, type VisitReason } from '@/core/domain';
import { LivePage, type Render } from '@/demo/live';
import { demoStore } from '@/demo/store';
import { BookingFlow } from './BookingFlow';

/** The booking form with today's dates. ?reason= and ?service= preselect the visit. */
const render: Render = async (sp) => {
  const store = await demoStore();
  const { rules, clinic } = await store.getSettings();
  const reason = sp.reason?.toUpperCase();
  const service = (await store.listServices()).find((s) => s.slug === sp.service);
  return (
    <BookingFlow
      initialDates={bookableDates(await store.getSettings(), 'CONSULTATION')}
      advancePaise={quote('CONSULTATION', rules, clinic.currency).advance}
      holdMinutes={rules.holdMinutes}
      slotMinutes={rules.slotDurationMinutes}
      daysShown={rules.bookingWindowDays + 1}
      initialReason={(VISIT_REASONS as readonly string[]).includes(reason ?? '') ? (reason as VisitReason) : undefined}
      service={service && { slug: service.slug, title: service.title }}
    />
  );
};

export function BookingSection() {
  return <LivePage render={render} />;
}
