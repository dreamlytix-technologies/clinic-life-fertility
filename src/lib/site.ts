import type { Metadata } from 'next';

/** Used in link previews. Vercel and Railway give their own address at build time; set NEXT_PUBLIC_SITE_URL for a custom domain. */
const hostDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.RAILWAY_PUBLIC_DOMAIN;
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? (hostDomain ? `https://${hostDomain}` : 'http://localhost:3103')).replace(/\/$/, '');
export const SITE_NAME = 'Life Fertility Centre';
export const SITE_TITLE = 'Life Fertility Centre, Malda — Dr. Debchandan Roy, Gynaecologist & Fertility Specialist';
export const DEFAULT_DESCRIPTION =
  'Life Fertility Centre in Mokdumpur, Malda: gynaecology, fertility (IVF, ICSI, IUI) and pregnancy care with Dr. Debchandan Roy, obstetrician, gynaecologist and laparoscopic surgeon. Mon–Sat 10 AM–2 PM. Book a consultation online.';

/** Per-page metadata with canonical, Open Graph and Twitter cards. */
export function pageMetadata(opts: {
  title?: string;
  description?: string;
  path: string;
  image?: string;
}): Metadata {
  const description = opts.description ?? DEFAULT_DESCRIPTION;
  const fullTitle = opts.title ? `${opts.title} · ${SITE_NAME}` : SITE_TITLE;
  const images = [{ url: opts.image ?? '/opengraph-image.png', alt: SITE_NAME }];
  return {
    title: opts.title ?? { absolute: fullTitle },
    description,
    alternates: { canonical: opts.path },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      locale: 'en_IN',
      url: opts.path,
      title: fullTitle,
      description,
      images,
    },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: images.map((i) => i.url) },
  };
}
