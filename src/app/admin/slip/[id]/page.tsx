import { notFound } from 'next/navigation';
import { HalfSlip } from '@/components/admin/HalfSlip';
import { PrintTools } from '@/components/admin/PrintTools';
import { canPrintSlip, canSeeBooking } from '@/core/admin/roles';
import { buildPublicBooking } from '@/core/booking/service';
import { zonedParts } from '@/core/booking/time';
import { api } from '@/lib/api';
import { requireAdminPage } from '@/lib/admin';

export const metadata = { title: 'Patient slip' };
export const dynamic = 'force-dynamic';

/**
 * The patient slip on its own, sized to half an A4 sheet (two slips per A4 page).
 * "Print slip" on the cards and the visit page loads this in a hidden frame and prints it directly.
 */
export default async function SlipPage({ params }: { params: Promise<{ id: string }> }) {
  const who = await requireAdminPage('slip.print');
  const { id } = await params;
  const store = await api.server.store();
  const a = await store.findById(id);
  const settings = await store.getSettings();
  const today = zonedParts(new Date(), settings.clinic.timezone).date;
  // Same rules as the Print slip button: paid, not future, not prescribed / completed.
  if (!a || !canSeeBooking(who.role, a, today) || !canPrintSlip(who.role, a, today)) notFound();
  const b = await buildPublicBooking(store, a);
  const printedAt = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: settings.clinic.timezone }).format(new Date());

  return (
    <div className="min-h-dvh bg-[#EDE6E3] pb-10 print:min-h-0 print:bg-white print:pb-0">
      {/* A4 portrait with no page margin: the slip itself is exactly the top half of the sheet. */}
      <style>{'@page { size: A4 portrait; margin: 0; } @media print { html, body { background: #fff !important; } }'}</style>
      <PrintTools auto={false} backHref={`/admin/appointments?date=${a.date}`} />
      <div className="mx-auto w-[210mm] bg-white shadow-[0_10px_40px_-20px_rgb(46_21_48/0.5)] print:shadow-none">
        <HalfSlip a={a} b={b} printedAt={printedAt} />
      </div>
    </div>
  );
}
