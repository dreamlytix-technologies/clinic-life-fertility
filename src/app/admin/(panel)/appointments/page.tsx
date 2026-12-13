import Link from 'next/link';
import { Card, StatusBadge } from '@/components/admin/ui';
import { DateField } from '@/components/ui/DateField';
import { Icon } from '@/components/ui/Icon';
import { addDaysISO, formatDateLong, formatTime12, zonedParts } from '@/core/booking/time';
import { balanceDue, BOOKING_STATUSES, formatMoney, GENDER_LABELS, hasVitals, isPrescribed, paidAtCentre, paidOnline, VISIT_REASON_LABELS, type BookingStatus, displayStatus, type DisplayStatus } from '@/core/domain';
import { consultationFeeOn } from '@/core/booking/pricing';
import { staffDayAvailability } from '@/core/admin/service';
import { FreeSlotCard, PaymentButton } from '@/components/admin/FrontDeskActions';
import { PrintSlipButton } from '@/components/admin/PrintSlipButton';
import { can, canPrintSlip, isActiveBooking, isFutureBooking, limitStatuses, paysAhead, seesFutureDates, visibleStatuses } from '@/core/admin/roles';
import { api } from '@/lib/api';
import { requireAdminPage } from '@/lib/admin';

export const metadata = { title: 'Appointments' };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';
const ACTIVE: BookingStatus[] = ['CONFIRMED', 'RESCHEDULED', 'PAYMENT_PENDING'];
/**
 * The choices in the status filter. Pending covers both pending codes, and
 * Cancelled and No-show are one choice:
 * the ₹210 is kept either way. ("CANCELLED" matches both, see below.)
 */
/* Online / Offline / Confirmed are all stored as CONFIRMED and split by payment (see displayStatus). */
const FILTER_OPTIONS: { value: DisplayStatus; label: string }[] = [
  { value: 'CANCELLED', label: 'Cancelled / No-show' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CONFIRMED', label: 'Confirmed (fully paid)' },
  { value: 'ONLINE', label: 'Online (paid online, balance due)' },
  { value: 'OFFLINE', label: 'Offline (booked at desk, unpaid)' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'REFUNDED', label: 'Refunded' },
].sort((a, b) => a.label.localeCompare(b.label)) as { value: DisplayStatus; label: string }[];
const SPLIT = new Set<string>(['CONFIRMED', 'ONLINE', 'OFFLINE']);
/** Cards shown with the light-red "cancelled" background (a cancellation and its refund steps). */
const CANCELLED_LOOK = new Set<BookingStatus>(['CANCELLED', 'REFUND_PENDING', 'REFUNDED']);
const PAGE_SIZE = 20;
const MAX_FETCH = 1000;

/** Page numbers to show: first, last, current ±1, with null for a gap ("…"). */
function pageList(page: number, pages: number): (number | null)[] {
  const keep = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const sorted = [...keep].sort((a, b) => a - b);
  return sorted.flatMap((n, i) => (i > 0 && n - sorted[i - 1]! > 1 ? [null, n] : [n]));
}

export default async function AppointmentsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const who = await requireAdminPage('bookings.view');
  const rxWrite = can(who.role, 'rx.write');
  const rxView = can(who.role, 'rx.view');
  const rxVitals = can(who.role, 'rx.vitals');
  const canPrint = can(who.role, 'slip.print');
  // Front desk (and Admin): "Payment" on Confirmed cards, "Add appointment" on free slots.
  const desk = can(who.role, 'bookings.edit');
  const sp = await searchParams;
  const store = await api.server.store();
  const settings = await store.getSettings();
  const today = zonedParts(new Date(), settings.clinic.timezone).date;

  const q = one(sp.q).trim().slice(0, 80);
  const statusParam = one(sp.status);
  // Doctor / Jr. Doctor cannot open future dates: a later date falls back to today.
  const noFuture = !seesFutureDates(who.role);
  const picked = /^\d{4}-\d{2}-\d{2}$/.test(one(sp.date)) ? one(sp.date) : today;
  const date = noFuture && picked > today ? today : picked;
  const status: BookingStatus[] =
    statusParam === 'active'
      ? ACTIVE
      : statusParam === 'CANCELLED'
        ? ['CANCELLED', 'NO_SHOW']
        : statusParam === 'PENDING'
          ? ['PENDING', 'PAYMENT_PENDING']
        : SPLIT.has(statusParam)
          ? ['CONFIRMED']
        : (BOOKING_STATUSES as readonly string[]).includes(statusParam)
          ? [statusParam as BookingStatus]
          : [];

  // Searching looks across all dates; otherwise show one day.
  // Stores return at most 200 per call, so follow the cursor up to MAX_FETCH.
  const fetchAll = async (filter: Parameters<typeof store.listAppointments>[0]) => {
    const out: Awaited<ReturnType<typeof store.listAppointments>>['items'] = [];
    let cursor: string | undefined;
    do {
      const r = await store.listAppointments({ ...filter, limit: 200, cursor });
      out.push(...r.items);
      cursor = r.nextCursor;
    } while (cursor && out.length < MAX_FETCH);
    return out.slice(0, MAX_FETCH);
  };
  // Doctors and Jr. Doctors only see confirmed / completed bookings, up to today.
  const allowed = limitStatuses(who.role, status);
  const fetched = allowed ? await fetchAll({ q: q || undefined, status: allowed, from: q ? undefined : date, to: q ? (noFuture ? today : undefined) : date }) : [];
  const all = SPLIT.has(statusParam) ? fetched.filter((a) => displayStatus(a) === statusParam) : fetched;
  const seen = visibleStatuses(who.role);
  // Doctor / Jr. Doctor: latest time first (the patient just seen is on top); Admin and Front desk keep time order.
  if (seen) all.sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`));
  const options = seen ? FILTER_OPTIONS.filter((o) => seen.includes((SPLIT.has(o.value) ? 'CONFIRMED' : o.value) as BookingStatus)) : FILTER_OPTIONS;

  // Free slots (nobody booked, still bookable) mixed in by time, for the front desk on a day view with no status filter.
  const free =
    desk && !q && !statusParam
      ? await staffDayAvailability(store, date).then((d) => (d.open ? d.slots.filter((x) => x.status !== 'PAST' && x.status !== 'UNAVAILABLE' && x.status !== 'FULLY_BOOKED' && x.remaining === x.capacity) : []))
      : [];
  type Entry = { kind: 'booking'; a: (typeof all)[number]; at: string } | { kind: 'free'; start: string; end: string; at: string };
  const entries: Entry[] = [...all.map((a) => ({ kind: 'booking' as const, a, at: `${a.date} ${a.startTime}` })), ...free.map((x) => ({ kind: 'free' as const, start: x.start, end: x.end, at: `${date} ${x.start}` }))];
  if (free.length) entries.sort((x, y) => x.at.localeCompare(y.at));
  const feeLabel = formatMoney(consultationFeeOn(settings.rules, date), settings.clinic.currency);

  const pages = Math.max(1, Math.ceil(entries.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Number.parseInt(one(sp.page), 10) || 1));
  const items = entries.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const link = (params: Record<string, string>) => {
    const p = new URLSearchParams(Object.entries(params).filter(([, v]) => v));
    return `/admin/appointments${p.size ? `?${p}` : ''}`;
  };
  const dayLabel = date === today ? 'Today' : date === addDaysISO(today, 1) ? 'Tomorrow' : date === addDaysISO(today, -1) ? 'Yesterday' : null;

  // Nothing to show: the page fills one screen and the "No appointments found" card takes the rest of it.
  const empty = items.length === 0;
  return (
    <div data-fit-screen={empty || undefined} className={`grid gap-4 ${empty ? 'min-h-[calc(100dvh-8rem)] grid-rows-[auto_1fr] lg:min-h-0 lg:flex-1' : ''}`}>
      {/* ------------------------------------------------ compact toolbar */}
      <Card className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
        {q ? (
          <h1 className="text-[1.15rem] font-bold text-plum-deep">
            Search: “{q}” <span className="text-[0.85rem] font-medium text-muted">· all dates</span>
          </h1>
        ) : (
          <div className="flex shrink-0 items-center gap-1.5">
            <Link href={link({ date: addDaysISO(date, -1), status: statusParam })} className="grid size-8 place-items-center rounded-lg text-plum ring-1 ring-line hover:bg-blush/40" aria-label="Previous day">
              <Icon name="arrowLeft" size={15} />
            </Link>
            <h1 className="px-1.5 text-[1.15rem] leading-tight font-bold whitespace-nowrap text-plum-deep">
              {dayLabel && <span className="mr-1.5 text-[0.7rem] font-bold tracking-[0.14em] text-gold-ink uppercase">{dayLabel}</span>}
              {formatDateLong(date)}
            </h1>
            {noFuture && date >= today ? (
              <span className="grid size-8 place-items-center rounded-lg text-plum/30 ring-1 ring-line" aria-hidden title="Future dates are not shown">
                <Icon name="arrow" size={15} />
              </span>
            ) : (
              <Link href={link({ date: addDaysISO(date, 1), status: statusParam })} className="grid size-8 place-items-center rounded-lg text-plum ring-1 ring-line hover:bg-blush/40" aria-label="Next day">
                <Icon name="arrow" size={15} />
              </Link>
            )}
            {date !== today && (
              <Link href={link({ status: statusParam })} className="ml-1 rounded-lg px-2.5 py-1 text-[0.8rem] font-semibold text-plum ring-1 ring-line hover:bg-blush/40">
                Today
              </Link>
            )}
          </div>
        )}

        <form method="get" className="ml-auto flex flex-wrap items-center gap-2">
          <DateField aria-label="Date" name="date" defaultValue={date} max={noFuture ? today : undefined} submitOnPick className="!min-h-9 !w-[10.5rem] !py-1 !text-[0.86rem]" />
          <select aria-label="Status" name="status" defaultValue={statusParam} className="field !min-h-9 !w-[10.5rem] shrink-0 !py-1 !text-[0.86rem]">
            <option value="">All statuses</option>
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <input
            aria-label="Search all dates"
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search: booking ID, name or mobile"
            title="Searches all dates"
            className="field !min-h-9 !w-[15rem] max-w-full !py-1 !text-[0.86rem]"
          />
          <button type="submit" className="btn btn-plum !min-h-9 shrink-0 !px-4 !text-[0.86rem]">
            Show
          </button>
          {(q || statusParam || date !== today) && (
            <Link href="/admin/appointments" className="btn btn-quiet !min-h-9 shrink-0 !px-3 !text-[0.86rem]">
              Clear
            </Link>
          )}
        </form>
      </Card>

      {/* ------------------------------------------------ cards */}
      {items.length === 0 ? (
        <Card className="grid h-full place-content-center place-items-center px-6 py-14 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-blush-light text-plum">
            <Icon name="calendar" size={22} />
          </span>
          <p className="mt-3 font-semibold text-plum-deep">No appointments found</p>
          <p className="mt-1 text-[0.86rem] text-muted">{q ? 'Try a different name, mobile number or booking ID.' : 'Nothing is booked for this day with these filters.'}</p>
        </Card>
      ) : (
        <ul /* auto-rows-fr: every card, booking or free slot, is the same height */ className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {items.map((e) => {
            if (e.kind === 'free')
              return (
                <li key={`free-${e.start}`}>
                  <FreeSlotCard date={date} slot={e.start} timeLabel={`${formatTime12(e.start)} – ${formatTime12(e.end)}`} dateLabel={formatDateLong(date)} fee={feeLabel} />
                </li>
              );
            const a = e.a;
            const rx = isPrescribed(a.prescription);
            const due = balanceDue(a);
            // Confirmed with money still due: only "Payment". Print slip appears once it is paid.
            const unpaid = a.status === 'CONFIRMED' && due > 0;
            const paidConfirmed = a.status === 'CONFIRMED' && due <= 0;
            // A future date is read-only, except that Admin may take the payment ahead (see below).
            const future = isFutureBooking(a, today);
            // A completed (prescribed) visit, any date: only "Prescribed", no Print slip.
            const pastDone = a.status === 'COMPLETED';
            const vitals = hasVitals(a.prescription);
            // What the Rx link would say. "Open" (no clinical permission) is never shown as a button.
            const rxKind = rx && rxView ? 'prescribed' : rxWrite ? 'addRx' : rxVitals ? (vitals ? 'vitalsDone' : 'addVitals') : 'open';
            // Buttons by STATUS; each role gets the ones it has permission for (Admin gets them all):
            //   Confirmed, money due → Payment (desk) + Add Rx / vitals (clinical)
            //   Confirmed, paid      → Add Rx / vitals (clinical) + Print slip (desk)
            //   Completed            → Prescribed
            //   Future date → Admin only: Payment, then Print slip once paid (no Rx)
            //   Pending, cancelled, no-show, refunded → none
            const buttons: ('payment' | 'rx' | 'print')[] = [];
            if (future) {
              // Future date: only Admin may take the payment ahead (then print the slip). Rx waits for the day.
              if (paysAhead(who.role) && isActiveBooking(a.status)) {
                if (desk && unpaid) buttons.push('payment');
                if (canPrint && canPrintSlip(who.role, a, today)) buttons.push('print');
              }
            } else {
              if (pastDone) {
                if (rxKind === 'prescribed') buttons.push('rx');
              } else if (isActiveBooking(a.status)) {
                if (desk && unpaid) buttons.push('payment');
                if (rxKind !== 'open') buttons.push('rx');
                if (canPrint && canPrintSlip(who.role, a, today)) buttons.push('print');
              }
            }
            return (
              <li key={a.id}>
                <Card
                  className={`flex h-full flex-col overflow-hidden ${
                    a.status === 'COMPLETED'
                      ? '!bg-[#EEF6F0] !ring-[#CFE5D6]'
                      : CANCELLED_LOOK.has(a.status)
                        ? '!bg-[#FBEFF1] !ring-[#EFD2D7]'
                        : paidConfirmed
                          ? '!bg-[#EEF2FA] !ring-[#D3DCEE]'
                          : ''
                  }`}
                >
                  {/* The card itself is not clickable (any role): only its buttons act. */}
                  <div className="flex flex-1 flex-col gap-2.5 px-4 pt-3.5 pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <span>
                        {q && <span className="block text-[0.72rem] font-semibold text-muted">{a.date}</span>}
                        <span className="block text-[0.84rem] leading-none whitespace-nowrap text-plum-deep tabular-nums">
                          {formatTime12(a.startTime)} – {formatTime12(a.endTime)}
                        </span>
                        <span className="mt-1 block font-mono text-[0.68rem] text-muted">{a.reference}</span>
                      </span>
                      <StatusBadge status={displayStatus(a)} small />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[0.98rem] font-bold">{a.patient.patientName}</p>
                      <p className="text-[0.78rem] text-muted">
                        {a.patient.age} yrs{a.patient.gender ? ` · ${GENDER_LABELS[a.patient.gender]}` : ''}
                        {' · '}
                        <span className="tabular-nums">{a.patient.contactNumber}</span>
                      </p>
                      <p className="flex items-center gap-1.5 text-[0.78rem] text-ink-soft">
                        <Icon name="heart" size={12} className="shrink-0 text-muted" />
                        <span className="truncate">{a.visitReason ? VISIT_REASON_LABELS[a.visitReason] : 'Consultation'}</span>
                      </p>
                    </div>
                  </div>
                  {buttons.length > 0 && (
                    <div className={`grid divide-x divide-line border-t border-line text-[0.78rem] font-semibold ${buttons.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      {buttons.includes('payment') && (
                        <PaymentButton
                          id={a.id}
                          patientName={a.patient.patientName}
                          age={a.patient.age}
                          gender={a.patient.gender}
                          contactNumber={a.patient.contactNumber}
                          email={a.patient.email}
                          reference={a.reference}
                          currency={a.currency}
                          fee={a.consultationFee}
                          paidOnline={paidOnline(a)}
                          paidAtCentre={paidAtCentre(a)}
                          due={due}
                        />
                      )}
                      {buttons.includes('rx') && (
                        <Link
                          href={`/admin/appointments/${a.id}#${rxKind === 'addVitals' || rxKind === 'vitalsDone' ? 'vitals' : 'prescription'}`}
                          className={`flex items-center justify-center gap-1.5 py-2 hover:bg-blush/40 ${rxKind === 'prescribed' || rxKind === 'vitalsDone' ? 'text-ok' : 'text-plum'}`}
                        >
                          {rxKind === 'prescribed' ? (
                            <>
                              <Icon name="check" size={14} strokeWidth={2.4} /> Prescribed
                            </>
                          ) : rxKind === 'addRx' ? (
                            <>
                              <Icon name="flask" size={14} /> Add Rx
                            </>
                          ) : rxKind === 'vitalsDone' ? (
                            <>
                              <Icon name="check" size={14} strokeWidth={2.4} /> Vitals done
                            </>
                          ) : rxKind === 'addVitals' ? (
                            <>
                              <Icon name="heart" size={14} /> Add vitals
                            </>
                          ) : (
                            <>
                              <Icon name="arrow" size={14} /> Open
                            </>
                          )}
                        </Link>
                      )}
                      {buttons.includes('print') && (
                        <PrintSlipButton id={a.id} className="flex items-center justify-center gap-1.5 py-2 text-plum hover:bg-blush/40 disabled:opacity-60" />
                      )}
                    </div>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
      {entries.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[0.78rem] text-muted">
            Showing {(page - 1) * PAGE_SIZE + 1}–{(page - 1) * PAGE_SIZE + items.length} of {entries.length}: {all.length} {all.length === 1 ? 'booking' : 'bookings'}
            {free.length > 0 && ` · ${free.length} free ${free.length === 1 ? 'slot' : 'slots'}`}
            {all.length === MAX_FETCH ? ` (first ${MAX_FETCH}; narrow the filters to see more)` : ''}
          </p>
          {pages > 1 && (
            <nav aria-label="Pages" className="flex items-center gap-1">
              {(() => {
                const here = { q, status: statusParam, date: q || date === today ? '' : date };
                const to = (n: number) => link({ ...here, page: n > 1 ? String(n) : '' });
                const box = 'grid min-w-8 h-8 place-items-center rounded-lg px-2 text-[0.8rem] font-semibold tabular-nums ring-1';
                return (
                  <>
                    {page > 1 ? (
                      <Link href={to(page - 1)} className={`${box} text-plum ring-line hover:bg-blush/40`} aria-label="Previous page">
                        <Icon name="arrowLeft" size={14} />
                      </Link>
                    ) : (
                      <span className={`${box} text-muted/50 ring-line`} aria-hidden>
                        <Icon name="arrowLeft" size={14} />
                      </span>
                    )}
                    {pageList(page, pages).map((n, i) =>
                      n === null ? (
                        <span key={`gap-${i}`} className="px-1 text-[0.8rem] text-muted">
                          …
                        </span>
                      ) : n === page ? (
                        <span key={n} aria-current="page" className={`${box} bg-plum-deep text-cream ring-plum-deep`}>
                          {n}
                        </span>
                      ) : (
                        <Link key={n} href={to(n)} className={`${box} bg-paper text-ink-soft ring-line hover:bg-blush/40`}>
                          {n}
                        </Link>
                      ),
                    )}
                    {page < pages ? (
                      <Link href={to(page + 1)} className={`${box} text-plum ring-line hover:bg-blush/40`} aria-label="Next page">
                        <Icon name="arrow" size={14} />
                      </Link>
                    ) : (
                      <span className={`${box} text-muted/50 ring-line`} aria-hidden>
                        <Icon name="arrow" size={14} />
                      </span>
                    )}
                  </>
                );
              })()}
            </nav>
          )}
        </div>
      )}
    </div>
  );
}
