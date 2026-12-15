import { DoctorIntro, PregnancyFeature, VideoSection } from '@/components/home/HomeSections';
import { Hero } from '@/components/home/Hero';
import { InTheNews } from '@/components/home/InTheNews';
import { TreatmentBento } from '@/components/home/TreatmentBento';
import { StatsBand } from '@/components/sections/StatsBand';
import { JsonLd } from '@/components/ui/JsonLd';
import { site } from '@/lib/siteData';
import { practiceJsonLd } from '@/lib/seo';
import { pageMetadata } from '@/lib/site';

export const metadata = pageMetadata({ path: '/' });

export default function HomePage() {
  return (
    <>
      <JsonLd data={practiceJsonLd(site.settings, site.doctor, site.services, { rating: true })} />
      <Hero />
      <DoctorIntro />
      <InTheNews />
      <TreatmentBento />
      <StatsBand />
      <PregnancyFeature />
      <VideoSection />
    </>
  );
}
