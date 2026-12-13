import Link from 'next/link';
import { RangeFilter, rangeTitle, resolveRange } from '@/components/admin/RangeFilter';
import { Card, CardTitle, PageHeader, Stat } from '@/components/admin/ui';
import { Pager, paginate } from '@/components/admin/Pager';
import { Icon } from '@/components/ui/Icon';
import { listRange, paidOnline, summarise } from '@/core/admin/reports';
import { formatDateShort, zonedParts } from '@/core/booking/time';
import { formatMoney } from '@/core/domain';
import { api } from '@/lib/api';
import { requireAdminPage } from '@/lib/admin';

export const metadata = { title: 'Reports' };

const PAGE_SIZE = 20;

export default async function ReportsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage('payments.view');
  const sp = await searchParams;
  const store = await api.server.store();
  const settings = await store.getSettings();
  const today = zonedParts(new Date(), settings.clinic.timezone).date;
  const range = resolveRange(sp, today);
  const { from, to } = range;

  const items = await listRange(store, from, to);
  const s = summarise(items);

  // One row per day: booked (all paid bookings), seen, cancelled (incl. no-show), and money.
  const CANCELLED = ['CANCELLED', 'NO_SHOW', 'REFUND_PENDING', 'REFUNDED'];
  const BOOKED = ['CONFIRMED', 'RESCHEDULED', 'COMPLETED', ...CANCELLED];
  type Day = { booked: number; seen: number; cancelled: number; online: number; atCentre: number };
  const days = new Map<string, Day>();
  for (const a of items) {
    const d = days.get(a.date) ?? { booked: 0, seen: 0, cancelled: 0, online: 0, atCentre: 0 };
    const paid = paidOnline(a);
    d.online += paid;
    if (BOOKED.includes(a.status)) d.booked += 1;
    if (a.status === 'COMPLETED') {
      d.seen += 1;
      d.atCentre += Math.max(0, a.consultationFee - paid);
    }
    if (CANCELLED.includes(a.status)) d.cancelled += 1;
    days.set(a.date, d);
  }
  const rows = [...days.entries()].sort(([a], [b]) => a.localeCompare(b));
  const sum = (k: keyof Day) => rows.reduce((n, [, v]) => n + v[k], 0);
  const pg = paginate(rows, sp.page, PAGE_SIZE);

  return (
    <div data-fit-screen className="grid gap-4 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
      <PageHeader
        kicker="Reports"
        title={rangeTitle(range, formatDateShort)}
        intro="Totals for the period: registration fees paid online, and consultation charges due at the centre for patients who were seen."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <RangeFilter basePath="/admin/reports" preset={range.preset} />
            <a href={`/api/admin/export?from=${from}&to=${to}`} className="btn btn-plum !min-h-10 !px-5">
              <Icon name="download" size={17} /> Download Excel (CSV)
            </a>
          </div>
        }
      />

      <div className="grid shrink-0 grid-cols-2 gap-2 lg:grid-cols-4">
        <Stat label="Collected online" value={formatMoney(s.online)} tone="text-ok" accent="bg-ok" hint="Registration fees" />
        <Stat label="Due at the centre" value={formatMoney(s.atCentre)} accent="bg-gold" hint={`From ${s.seen} patients seen`} />
        <Stat label="Total" value={formatMoney(s.online + s.atCentre)} tone="text-plum" accent="bg-plum" hint="Online + at the centre" />
        <Stat label="Booked" value={sum('booked')} accent="bg-ink-soft/50" hint={`${sum('seen')} seen · ${sum('cancelled')} cancelled`} />
      </div>

      <Card className="lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
        <CardTitle aside={<span className="text-[0.8rem] text-muted">{rows.length} days</span>}>Day by day</CardTitle>
        {rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-[0.9rem] text-muted">No bookings in this period.</p>
        ) : (
          <div className="overflow-auto lg:min-h-0 lg:flex-1">
            <table className="w-full min-w-[40rem] text-[0.86rem] tabular-nums">
              <thead className="sticky top-0 z-10 bg-paper text-[0.72rem] font-bold tracking-wide text-muted uppercase">
                <tr className="border-b border-line">
                  <th className="px-5 py-2.5 text-left">Date</th>
                  <th className="px-3 py-2.5 text-right">Booked</th>
                  <th className="px-3 py-2.5 text-right">Seen</th>
                  <th className="px-3 py-2.5 text-right" title="Cancelled or did not come">Cancelled</th>
                  <th className="px-3 py-2.5 text-right">Online</th>
                  <th className="px-3 py-2.5 text-right">At centre</th>
                  <th className="px-5 py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {pg.items.map(([d, v]) => (
                  <tr key={d} className="hover:bg-blush/25">
                    <td className="px-5 py-2.5">
                      <Link href={`/admin/appointments?date=${d}`} className="font-semibold text-plum hover:underline">
                        {formatDateShort(d)}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold">{v.booked}</td>
                    <td className="px-3 py-2.5 text-right text-ok">{v.seen}</td>
                    <td className={`px-3 py-2.5 text-right ${v.cancelled ? 'text-danger' : 'text-muted'}`}>{v.cancelled}</td>
                    <td className="px-3 py-2.5 text-right">{formatMoney(v.online)}</td>
                    <td className="px-3 py-2.5 text-right">{formatMoney(v.atCentre)}</td>
                    <td className="px-5 py-2.5 text-right font-bold text-plum-deep">{formatMoney(v.online + v.atCentre)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="sticky bottom-0 z-10 bg-paper">
                <tr className="border-t-2 border-line font-bold text-plum-deep">
                  <td className="px-5 py-2.5">Total</td>
                  <td className="px-3 py-2.5 text-right">{sum('booked')}</td>
                  <td className="px-3 py-2.5 text-right">{sum('seen')}</td>
                  <td className="px-3 py-2.5 text-right">{sum('cancelled')}</td>
                  <td className="px-3 py-2.5 text-right">{formatMoney(sum('online'))}</td>
                  <td className="px-3 py-2.5 text-right">{formatMoney(sum('atCentre'))}</td>
                  <td className="px-5 py-2.5 text-right">{formatMoney(sum('online') + sum('atCentre'))}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
        <Pager {...pg} shown={pg.items.length} unit={['day', 'days']} href={(n) => `/admin/reports?range=${range.preset}${n > 1 ? `&page=${n}` : ''}`} />
      </Card>
    </div>
  );
}
