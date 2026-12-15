import type { Metadata, Viewport } from 'next';
import { Figtree } from 'next/font/google';
import { DEFAULT_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from '@/lib/site';
import './globals.css';

// One family across the whole site: Figtree (variable weight 300–900).
const figtree = Figtree({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-figtree',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: `%s · ${SITE_NAME}` },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  // Demo: keep every page out of Google until the clinic has approved the content.
  robots: { index: false, follow: false },
  formatDetection: { telephone: false },
  openGraph: { siteName: SITE_NAME, locale: 'en_IN', type: 'website' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: '#2E1530',
  width: 'device-width',
  initialScale: 1,
};

/**
 * Root shell only. The public site's header/footer live in `(site)/layout.tsx`;
 * the staff panel has its own layout under `admin/`.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${figtree.variable}`} suppressHydrationWarning>
      <head>
        <script
          // Enables reveal-on-scroll only when JS runs (content stays visible otherwise).
          dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
