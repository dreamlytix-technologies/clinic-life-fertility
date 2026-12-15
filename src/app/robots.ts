import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

/** Crawling is allowed so that search engines can read each page's "noindex" (see lib/site.ts). */
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', allow: '/' }] };
}
