import { CLINIC, LINKS, whatsappLink } from '@/data';
import Link from 'next/link';
import { Location } from '@/components/sections/Location';
import { Icon } from '@/components/ui/Icon';
import { PageHero } from '@/components/ui/bits';
import { JsonLd } from '@/components/ui/JsonLd';
import { api } from '@/lib/api';
import { crumbs, practiceJsonLd } from '@/lib/seo';
import { pageMetadata } from '@/lib/site';

export const metadata = pageMetadata({
  title: 'Contact & Directions',
  description:
    'Contact Life Fertility Centre, Thakurdas Babu Lane, near Employment Exchange Office, Singatala, Mokdumpur, Malda 732103. Phone +91 87598 35989, WhatsApp +91 75869 63412.',
  path: '/contact',
});

export default async function ContactPage() {
  const site = await api.server.site();
  return (
    <>
      <JsonLd data={practiceJsonLd(site.settings, site.doctor, site.services)} />
      <JsonLd data={crumbs([{ name: 'Contact', path: '/contact' }])} />
      <PageHero
        kicker="Contact"
        title={
          <>
            Talk to <span className="accent">the centre</span>
          </>
        }
        intro="Call or WhatsApp during clinic hours. To book a time with the doctor, use online booking."
      />
      <section aria-labelledby="reach-title" className="py-14 lg:py-20">
        <div className="shell">
          <h2 id="reach-title" className="sr-only">
            Ways to reach the centre
          </h2>
          {/* Four ways to get in touch, side by side on desktop. */}
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: 'phone' as const, label: 'Call', value: CLINIC.phoneDisplay, action: 'Tap to call', href: `tel:${CLINIC.phone}` },
              { icon: 'whatsapp' as const, label: 'WhatsApp', value: CLINIC.whatsappDisplay, action: 'Open a chat', href: whatsappLink(), external: true },
              { icon: 'mail' as const, label: 'Email', value: CLINIC.email, action: 'Write an email', href: `mailto:${CLINIC.email}` },
              { icon: 'facebook' as const, label: 'Facebook', value: 'debchandan.roy', action: 'Visit the page', href: LINKS.facebook, external: true },
            ].map((c) => (
              <li key={c.label}>
                <a
                  href={c.href}
                  {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  className="panel group flex h-full flex-col gap-4 p-6 transition hover:-translate-y-0.5 hover:border-plum hover:shadow-[0_18px_40px_-28px_rgb(46_21_48/0.6)]"
                >
                  <span className="flex size-12 items-center justify-center rounded-xl bg-blush-light text-plum transition group-hover:bg-plum group-hover:text-cream">
                    <Icon name={c.icon} size={22} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[0.76rem] font-semibold tracking-wide text-muted uppercase">{c.label}</span>
                    <span className="mt-1 block text-[1.05rem] font-semibold [overflow-wrap:anywhere]">{c.value}</span>
                  </span>
                  <span className="mt-auto inline-flex items-center gap-1.5 text-[0.88rem] font-semibold text-plum">
                    {c.action} <Icon name="arrow" size={16} className="transition group-hover:translate-x-0.5" />
                    {c.external && <span className="sr-only">(opens in a new tab)</span>}
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <div className="mt-6 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <div className="on-dark flex flex-col justify-between gap-5 rounded-[var(--radius-card)] bg-plum p-6 text-cream sm:flex-row sm:items-center sm:p-8">
              <div>
                <p className="kicker">Appointments</p>
                <p className="mt-2 font-display text-[1.35rem] leading-snug font-semibold">
                  Pick a time with <span className="accent">Dr. Debchandan Roy</span>
                </p>
                <p className="mt-1 text-[0.92rem] text-cream/75">Choose a free slot and pay the registration fee online.</p>
              </div>
              <Link href="/appointment" className="btn btn-cream shrink-0">
                Book online <Icon name="arrow" size={18} />
              </Link>
            </div>
            <div role="note" className="flex gap-3 rounded-[var(--radius-card)] border border-danger/40 bg-blush-light p-6 text-[0.95rem]">
              <Icon name="alert" size={22} className="mt-0.5 flex-none text-danger" />
              <p>
                <strong className="font-semibold">Bleeding or severe pain in pregnancy?</strong> Don’t wait for a call back; go to the nearest
                hospital straight away.
              </p>
            </div>
          </div>
        </div>
      </section>
      <div className="border-t border-line">
        <Location settings={site.settings} headingId="contact-visit-title" />
      </div>
    </>
  );
}
