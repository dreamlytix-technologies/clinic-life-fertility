import Link from 'next/link';
import type { PreviousVisit } from '@/core/admin/visits';
import { daysBetween, formatDateLong, formatDateShort } from '@/core/booking/time';
import { hasVitals, isPrescribed, VISIT_REASON_LABELS } from '@/core/domain';
import { Icon } from '@/components/ui/Icon';
import { Card, CardTitle, StatusBadge } from './ui';

const medGrid = '@2xl:grid-cols-[2rem_minmax(0,1fr)_4.5rem_6.5rem_11rem]';

/**
 * Earlier visits of the same patient (same mobile + name), newest first.
 * Sits under the Prescription card; each visit opens like a prescription so the doctor can compare.
 */
export function PreviousVisits({ visits, currentDate, rxView, rxPrint = true }: { visits: PreviousVisit[]; currentDate: string; rxView: boolean; rxPrint?: boolean }) {
  const due = visits.find((v) => v.prescription?.followUp)?.prescription?.followUp;
  const late = due ? daysBetween(due, currentDate) : 0;

  return (
    <Card>
      <CardTitle aside={visits.length > 0 && <span className="rounded-full bg-cream px-2 py-0.5 text-[0.72rem] font-semibold text-muted ring-1 ring-line">{visits.length} earlier</span>}>
        <span className="inline-flex items-center gap-2">
          <Icon name="calendar" size={16} className="text-gold-ink" /> Previous visits
        </span>
      </CardTitle>

      {visits.length === 0 ? (
        <p className="px-5 py-4 text-[0.84rem] text-muted">First visit. No earlier bookings for this patient (same mobile and name).</p>
      ) : (
        <>
          {due && (
            <p className={`border-b border-line px-5 py-2 text-[0.8rem] ${Math.abs(late) <= 3 ? 'text-ok' : late > 0 ? 'text-warn' : 'text-ink-soft'}`}>
              Follow-up was due {formatDateShort(due)}
              {' · '}
              {Math.abs(late) <= 3 ? 'came on time' : late > 0 ? `${late} days late` : `${-late} days early`}
            </p>
          )}
          <ol className="@container grid gap-2.5 px-4 py-4">
            {visits.map((v, i) => (
              <Visit key={v.id} v={v} n={visits.length - i} latest={i === 0} ago={daysBetween(v.date, currentDate)} rxView={rxView} rxPrint={rxPrint} />
            ))}
          </ol>
        </>
      )}
    </Card>
  );
}

/** n = visit number counted from the first visit (1 = first ever); latest = the most recent earlier visit. */
function Visit({ v, n, latest, ago, rxView, rxPrint }: { v: PreviousVisit; n: number; latest: boolean; ago: number; rxView: boolean; rxPrint: boolean }) {
  const rx = rxView ? v.prescription : undefined;
  const prescribed = isPrescribed(rx);
  const vitals = rx && hasVitals(rx) ? rx.vitals : undefined;
  const chips = [vitals?.weight && ['Weight', vitals.weight], vitals?.bp && ['BP', vitals.bp], vitals?.lmp && ['LMP', vitals.lmp]].filter(Boolean) as [string, string][];
  const empty = !rx || (!prescribed && !hasVitals(rx));

  return (
    <li>
      <details
        open={latest}
        className="group overflow-hidden rounded-xl border-l-4 border-l-line bg-paper ring-1 ring-line transition open:border-l-plum open:shadow-[var(--shadow-card)] open:ring-plum/30"
      >
        <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-2.5 hover:bg-blush/30 group-open:bg-blush/40 [&::-webkit-details-marker]:hidden">
          <span
            className="grid size-9 shrink-0 place-items-center rounded-full bg-cream text-[0.8rem] leading-none font-bold text-plum-deep ring-1 ring-line group-open:bg-plum group-open:text-white group-open:ring-plum"
            title={`Visit ${n}`}
            aria-label={`Visit ${n}`}
          >
            V{n}
          </span>
          <span className="w-32 shrink-0 leading-tight">
            <span className="block text-[0.86rem] font-semibold text-plum-deep">
              {formatDateShort(v.date)}
              {latest && <span className="ml-1.5 rounded bg-gold-ink/10 px-1 py-px align-middle text-[0.62rem] font-bold tracking-wide text-gold-ink uppercase">Last</span>}
            </span>
            <span className="block text-[0.72rem] text-muted">{ago <= 0 ? 'same day' : ago < 60 ? `${ago} days ago` : `${Math.round(ago / 30)} months ago`}</span>
          </span>
          <span className="min-w-0 flex-1 truncate text-[0.82rem] text-ink-soft">
            {v.visitReason ? VISIT_REASON_LABELS[v.visitReason] : 'Consultation'}
            {rx?.diagnosis && <span className="font-semibold text-plum-deep"> · {rx.diagnosis}</span>}
          </span>
          {prescribed && (
            <span className="hidden shrink-0 items-center gap-1 rounded-full bg-cream px-2 py-0.5 text-[0.7rem] font-semibold text-plum ring-1 ring-line sm:inline-flex">
              <span className="font-display italic">℞</span> {rx!.medicines.length} med{rx!.medicines.length === 1 ? '' : 's'}
            </span>
          )}
          <StatusBadge status={v.status} small />
          <Icon name="arrow" size={12} className="shrink-0 text-muted transition group-open:rotate-90" />
        </summary>

        <div className="grid gap-3 border-t border-line px-4 py-3.5 text-[0.84rem]">
          {empty ? (
            <p className="text-muted">{rxView ? 'No vitals or prescription were recorded for this visit.' : 'Clinical details are visible to clinical staff only.'}</p>
          ) : (
            <>
              {chips.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {chips.map(([k, val]) => (
                    <span key={k} className="rounded-md bg-paper px-2 py-0.5 text-[0.78rem] tabular-nums ring-1 ring-line">
                      <span className="text-muted">{k} </span>
                      <span className="font-semibold text-plum-deep">{val}</span>
                    </span>
                  ))}
                </div>
              )}

              {(rx!.complaints || rx!.diagnosis) && (
                <div className="grid gap-3 @2xl:grid-cols-2">
                  {rx!.complaints && <Block label="Complaints">{rx!.complaints}</Block>}
                  {rx!.diagnosis && <Block label="Diagnosis">{rx!.diagnosis}</Block>}
                </div>
              )}

              {rx!.medicines.length > 0 && (
                <div>
                  <p className={lbl}>
                    <span className="font-display text-[1rem] text-gold-ink normal-case italic">℞</span> Medicines
                  </p>
                  <div className="overflow-hidden rounded-lg bg-paper ring-1 ring-line">
                    <div className={`hidden gap-x-3 bg-cream/60 px-2 py-1 text-[0.68rem] font-semibold tracking-wide text-muted uppercase @2xl:grid ${medGrid}`} aria-hidden>
                      <span className="text-center">#</span>
                      <span>Medicine</span>
                      <span>Dose</span>
                      <span>When</span>
                      <span>Duration</span>
                    </div>
                    <ol className="divide-y divide-line">
                      {rx!.medicines.map((m, j) => (
                        <li key={j} className={`grid gap-x-3 px-2 py-1.5 @2xl:items-center @2xl:whitespace-nowrap ${medGrid}`}>
                          <span className="hidden text-center font-bold text-plum-deep tabular-nums @2xl:block">{j + 1}</span>
                          <span className="truncate font-semibold">
                            <span className="@2xl:hidden">{j + 1}. </span>
                            {m.name}
                          </span>
                          <span className="hidden tabular-nums @2xl:block">{m.dose || '—'}</span>
                          <span className="hidden @2xl:block">{m.when || '—'}</span>
                          <span className="hidden truncate @2xl:block" title={m.duration}>{m.duration || '—'}</span>
                          <span className="text-[0.78rem] text-muted @2xl:hidden">{[m.dose, m.when, m.duration].filter(Boolean).join(' · ')}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              )}

              {(rx!.tests || rx!.advice) && (
                <div className="grid gap-3 @2xl:grid-cols-2">
                  {rx!.tests && <Block label="Tests">{rx!.tests}</Block>}
                  {rx!.advice && <Block label="Advice">{rx!.advice}</Block>}
                </div>
              )}

              {rx!.followUp && (
                <p>
                  <span className={`${lbl} !inline`}>Follow-up </span>
                  <span className="font-semibold text-plum-deep">{formatDateLong(rx!.followUp)}</span>
                </p>
              )}
            </>
          )}

          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.76rem]">
            {rx?.signedBy && <span className="text-muted">Written by {rx.signedBy.name}</span>}
            <span className="ml-auto flex gap-4 font-semibold">
              <Link href={`/admin/appointments/view?id=${v.id}`} className="text-plum hover:underline">
                Open visit
              </Link>
              {prescribed && rxPrint && (
                <a href={`/admin/rx?id=${v.id}`} target="_blank" rel="noreferrer" className="text-plum hover:underline">
                  Print Rx
                </a>
              )}
            </span>
          </p>
        </div>
      </details>
    </li>
  );
}

const lbl = 'mb-1 block text-[0.7rem] font-semibold tracking-wide text-muted uppercase';

function Block({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className={lbl}>{label}</p>
      <p className="whitespace-pre-line text-ink-soft">{children}</p>
    </div>
  );
}
