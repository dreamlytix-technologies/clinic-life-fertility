import { BackToTop } from '@/components/layout/BackToTop';
import { MobileBookPill } from '@/components/layout/MobileBookPill';
import { NoticeMarquee } from '@/components/layout/NoticeMarquee';
import { RevealObserver } from '@/components/layout/RevealObserver';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { api } from '@/lib/api';
import { activeNotices } from '@/lib/notices';
import { isDemo } from '@/lib/server';

/** Public website chrome: notices, header, footer and floating buttons. */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [site, demo, staffNotices] = await Promise.all([
    api.server.site(),
    isDemo(),
    api.server
      .store()
      .then((s) => s.listStaffNotices())
      .catch(() => []),
  ]);
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-plum-deep focus:px-5 focus:py-3 focus:text-cream"
      >
        Skip to main content
      </a>
      <NoticeMarquee notices={activeNotices(site.settings, staffNotices)} />
      <SiteHeader />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <SiteFooter settings={site.settings} demo={demo} />
      <MobileBookPill />
      <BackToTop />
      <RevealObserver />
    </>
  );
}
