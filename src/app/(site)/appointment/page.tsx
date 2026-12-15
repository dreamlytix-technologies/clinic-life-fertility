import { CLINIC } from '@/data';
import { BookingSection } from '@/components/booking/BookingSection';
import { DemoNote } from '@/components/booking/DemoNote';
import { PageHero } from '@/components/ui/bits';
import { JsonLd } from '@/components/ui/JsonLd';
import { crumbs } from '@/lib/seo';
import { pageMetadata } from '@/lib/site';

export const metadata = pageMetadata({
  title: 'Book a Consultation Online',
  description:
    `Book a gynae, fertility or pregnancy consultation with Dr. Debchandan Roy at Life Fertility Centre, Malda. Choose a time, pay a ₹${CLINIC.advanceRupees} advance online, and pay the balance at the centre.`,
  path: '/appointment',
});

export default function AppointmentPage() {
  return (
    <>
      <JsonLd data={crumbs([{ name: 'Book a consultation', path: '/appointment' }])} />
      <PageHero
        kicker="Online booking"
        title={
          <>
            Book a <span className="accent">consultation</span>
          </>
        }
        intro="Three short steps. Your time is confirmed once the advance is paid."
      />
      <section className="py-10 lg:py-14">
        <div className="shell">
          <DemoNote className="mb-6" />
          <BookingSection />
        </div>
      </section>
    </>
  );
}
