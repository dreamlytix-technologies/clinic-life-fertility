import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: { default: 'Staff panel', template: '%s · Staff panel' },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-[#F8F3F1] text-ink">{children}</div>;
}
