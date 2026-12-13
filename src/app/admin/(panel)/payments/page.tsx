import Link from 'next/link';
import { RangeFilter, rangeTitle, resolveRange } from '@/components/admin/RangeFilter';
import { Card, CardTitle, PageHeader, PaymentBadge, StatusBadge } from '@/components/admin/ui';
import { Pager, paginate } from '@/components/admin/Pager';
import { Icon } from '@/components/ui/Icon';
import { listRange, paidOnline } from '@/core/admin/reports';
import { formatDateShort, formatTime12, zonedParts } from '@/core/booking/time';
import { formatMoney, isOfflineBooking, onlinePayments, paidAtCentre, displayStatus } from '@/core/domain';
import { api } from '@/lib/api';
import { requireAdminPage } from '@/lib/admin';

export const metadata = { title: 'Payments' };

const PAGE_SIZE = 20;

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage('payments.view');
  const sp = await searchParams;
  const store = await api.server.store();
  const settings = await store.getSettings();
  const today = zonedParts(new Date(), settings.clinic.timezone).date;
  const range = resolveRange(sp, today);
  const { from, to } = range;

  const items = (await listRange(store, from, to)).sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime));
  // Online payments, plus bookings made at the centre (no online payment, so no transaction ID).
  const withMoney = items.filter((a) => a.payments.length > 0 || (isOfflineBooking(a) && !['PENDING', 'EXPIRED', 'FAILED'].includes(a.status)));
  const offlineCount = withMoney.filter(isOfflineBooking).length;
  const online = withMoney.reduce((sum, a) => sum + paidOnline(a), 0);
  const pg = paginate(withMoney, sp.page, PAGE_SIZE);

  return (
    <div data-fit-screen className="grid gap-4 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
      <PageHeader
        kicker="Payments"
        title={rangeTitle(range, formatDateShort)}
        intro="Every booking in this period: online registration-fee payments with their transaction ID, and offline bookings made at the centre."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <RangeFilter basePath="/admin/payments" preset={range.preset} />
            <a href={`/api/admin/export?from=${from}&to=${to}`} className="btn btn-plum !min-h-10 !px-5">
              <Icon name="download" size={17} /> Download Excel (CSV)
            </a>
          </div>
        }
      />

      <Card className="lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
        <CardTitle
          aside={
            <span className="text-[0.8rem] text-muted">
              {withMoney.length - offlineCount} online · {offlineCount} offline · <span className="font-semibold text-ok">{formatMoney(online)}</span> collected
            </span>
          }
        >
          Payments
        </CardTitle>
        {withMoney.length === 0 ? (
          <p className="px-5 py-10 text-center text-[0.9rem] text-muted">No bookings in this period.</p>
        ) : (
          <div className="overflow-auto lg:min-h-0 lg:flex-1">
            <table className="w-full min-w-[46rem] text-left text-[0.86rem]">
              <thead className="sticky top-0 z-10 bg-paper text-[0.72rem] font-bold tracking-wide text-muted uppercase">
                <tr className="border-b border-line">
                  <th className="px-5 py-2.5">Visit</th>
                  <th className="px-3 py-2.5">Patient</th>
                  <th className="px-3 py-2.5">Transaction</th>
                  <th className="px-3 py-2.5">Payment</th>
                  <th className="px-3 py-2.5 text-right">Online</th>
                  <th className="px-3 py-2.5 text-right">At centre</th>
                  <th className="px-3 py-2.5 text-right">Fee</th>
                  <th className="px-5 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {pg.items.map((a) => {
                  const online = onlinePayments(a);
                  const p = online.find((x) => x.status === 'PAID') ?? online.at(-1);
                  const centre = paidAtCentre(a);
                  return (
                    <tr key={a.id} className="align-top hover:bg-blush/25">
                      <td className="px-5 py-3 whitespace-nowrap">
                        <span className="block font-semibold">{formatDateShort(a.date)}</span>
                        <span className="block text-[0.76rem] text-muted">{formatTime12(a.startTime)}</span>
                      </td>
                      <td className="px-3 py-3">
                        <Link href={`/admin/appointments/${a.id}`} className="font-semibold text-plum hover:underline">
                          {a.patient.patientName}
                        </Link>
                        <span className="block font-mono text-[0.72rem] text-muted">{a.reference}</span>
                      </td>
                      <td className="px-3 py-3 font-mono text-[0.74rem] text-ink-soft">
                        {p ? (p.providerPaymentId ?? '—') : <OfflineTag />}
                      </td>
                      <td className="px-3 py-3">
                        {p ? <PaymentBadge status={p.status} /> : <span className="text-[0.8rem] font-semibold text-ink-soft">At centre</span>}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold whitespace-nowrap">{formatMoney(paidOnline(a))}</td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">{centre ? <span className="font-semibold text-ok">{formatMoney(centre)}</span> : <span className="text-muted">—</span>}</td>
                      <td className="px-3 py-3 text-right whitespace-nowrap text-muted">{formatMoney(a.consultationFee)}</td>
                      <td className="px-5 py-3"><StatusBadge status={displayStatus(a)} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pager {...pg} shown={pg.items.length} unit={['booking', 'bookings']} href={(n) => `/admin/payments?range=${range.preset}${n > 1 ? `&page=${n}` : ''}`} />
      </Card>
    </div>
  );
}

/** Shown in place of a transaction ID for bookings made at the centre. */
function OfflineTag() {
  return (
    <span className="inline-flex items-center rounded-full bg-gold-soft px-2 py-0.5 font-sans text-[0.7rem] font-bold tracking-wide text-gold-ink uppercase">
      Offline
    </span>
  );
}
