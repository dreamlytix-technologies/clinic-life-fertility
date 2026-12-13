import Link from 'next/link';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Icon } from '@/components/ui/Icon';
import { api } from '@/lib/api';
import { isDemo } from '@/lib/server';

/** Root 404 sits outside the (site) group, so it brings its own header and footer. */
export default async function NotFound() {
  const [site, demo] = await Promise.all([api.server.site(), isDemo()]);
  return (
    <>
    <SiteHeader />
    <main id="main">
    <section className="shell grid min-h-[60vh] place-items-center py-20 text-center">
      <div className="max-w-xl">
        <p className="numeral text-[6rem] leading-none text-gold-ink">404</p>
        <h1 className="t-1 mt-4">
          This page <span className="accent">isn’t here</span>
        </h1>
        <p className="intro mt-4">The link may be old or mistyped. These pages may help instead.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn btn-plum">
            Home
          </Link>
          <Link href="/treatments" className="btn btn-line">
            Treatments
          </Link>
          <Link href="/appointment" className="btn btn-line">
            Book a consultation <Icon name="arrow" size={18} />
          </Link>
        </div>
      </div>
    </section>
    </main>
    <SiteFooter settings={site.settings} demo={demo} />
    </>
  );
}
