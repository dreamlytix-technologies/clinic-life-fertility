import Link from "next/link";
import { Fragment } from "react";
import { Card, CardTitle, StatusBadge } from "@/components/admin/ui";
import { Icon } from "@/components/ui/Icon";
import { listRange, summarise } from "@/core/admin/reports";
import { resolveDayHours, formatRanges } from "@/core/booking/schedule";
import { addDaysISO, formatDateLong, formatDateShort, toMinutes, formatTime12, zonedParts } from "@/core/booking/time";
import { displayStatus, formatMoney, GENDER_LABELS, hasVitals, isPrescribed, VISIT_REASON_LABELS, type AppointmentRecord } from "@/core/domain";
import { can, canSeeStatus, ROLE_LABELS } from "@/core/admin/roles";
import { api } from "@/lib/api";
import { requireAdminPage } from "@/lib/admin";

export const metadata = { title: "Dashboard" };

const WAITING = new Set(["CONFIRMED", "RESCHEDULED"]);
const COUNTED = new Set(["CONFIRMED", "RESCHEDULED", "COMPLETED", "NO_SHOW"]);

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const who = await requireAdminPage();
  const denied = (await searchParams).denied === "1";
  const store = await api.server.store();
  const settings = await store.getSettings();
  const local = zonedParts(new Date(), settings.clinic.timezone);
  const today = local.date;
  const nowMin = local.minutes;
  const tomorrow = addDaysISO(today, 1);
  const monthStart = `${today.slice(0, 8)}01`;

  const weekStart = addDaysISO(today, -6);
  const all = await listRange(store, monthStart < weekStart ? monthStart : weekStart, tomorrow);
  const items = all.filter((a) => a.date >= monthStart && a.date <= tomorrow);
  const todayItems = items.filter((a) => a.date === today);
  const todayList = todayItems
    .filter((a) => !["PENDING", "EXPIRED", "FAILED"].includes(a.status) && canSeeStatus(who.role, a.status))
    // Latest time first for every role (same order as the doctor's view).
    .sort((a, b) => b.startTime.localeCompare(a.startTime));
  const money = can(who.role, "payments.view");
  const rx = can(who.role, "rx.view");

  // Last 7 days, for the bar chart.
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDaysISO(weekStart, i);
    const dayItems = all.filter((a) => a.date === date);
    return { date, n: dayItems.filter((a) => COUNTED.has(a.status)).length, online: summarise(dayItems).online };
  });
  const weekMax = Math.max(1, ...week.map((d) => d.n));
  const weekTotal = week.reduce((s, d) => s + d.n, 0);
  const upcomingChanges = settings.exceptions.filter((e) => e.date >= today).slice(0, 4);
  const t = summarise(todayItems);
  const m = summarise(items.filter((a) => a.date <= today));
  const tomorrowCount = items.filter((a) => a.date === tomorrow && COUNTED.has(a.status)).length;
  const due = todayItems.filter((a) => WAITING.has(a.status) && toMinutes(a.startTime) <= nowMin).length;

  const hours = resolveDayHours(today, settings.weekly, settings.exceptions);
  const openNow = hours.open && hours.ranges.some((r) => toMinutes(r.start) <= nowMin && nowMin < toMinutes(r.end));
  const opensLater = hours.open ? hours.ranges.find((r) => toMinutes(r.start) > nowMin) : undefined;

  const greet = nowMin < 12 * 60 ? "Good morning" : nowMin < 17 * 60 ? "Good afternoon" : "Good evening";
  const pct = t.bookings ? Math.round(((t.seen + t.noShow) / t.bookings) * 100) : 0;
  const seenPct = m.bookings ? Math.round((m.seen / m.bookings) * 100) : 0;
  const month = new Date(`${today}T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", timeZone: "UTC" });

  return (
    <div data-fit-screen className="grid gap-4 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
      {denied && (
        <p role="status" className="rounded-xl bg-gold-soft px-4 py-2.5 text-[0.88rem] font-medium text-warn">
          That page is not available for your role ({ROLE_LABELS[who.role]}). Ask an admin if you need access.
        </p>
      )}

      {/* Greeting */}
      <section className="relative overflow-hidden shrink-0 rounded-3xl bg-plum-deep px-6 py-6 text-cream sm:px-8 lg:py-4">
        <div aria-hidden className="pointer-events-none absolute -top-32 right-10 size-72 rounded-full bg-gold/15 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-x-8 gap-y-5">
          <div className="min-w-0 flex-1">
            <p className="text-[0.7rem] font-semibold tracking-[0.22em] text-cream/55 uppercase">{formatDateLong(today)}</p>
            <h1 className="mt-1 font-display text-[1.7rem] leading-tight font-bold tracking-[-0.02em] sm:text-[1.9rem]">
              {greet}, {who.name.split(" ")[0]}
            </h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.84rem] text-cream/70">
              <span className="inline-flex items-center gap-1.5 font-semibold text-cream">
                <span className={`size-2 rounded-full ${openNow ? "animate-pulse bg-[#7fd3a2]" : hours.open ? "bg-gold" : "bg-cream/40"}`} />
                {openNow ? "Open now" : opensLater ? `Opens ${formatTime12(opensLater.start)}` : "Closed"}
              </span>
              <span aria-hidden className="text-cream/30">/</span>
              <span>{hours.open ? formatRanges(hours.ranges) : (hours.exception?.label ?? "No clinic hours today")}</span>
            </p>
          </div>

          <div className="flex items-center gap-5">
            <Ring pct={pct} label={`${t.seen}/${t.bookings}`} />
            <Link
              href="/admin/appointments"
              className="group inline-flex items-center gap-2 rounded-full bg-cream py-2.5 pr-4 pl-5 text-[0.88rem] font-bold text-plum-deep transition hover:bg-white"
            >
              Appointments
              <Icon name="arrow" size={16} className="transition group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Numbers */}
      <div className="grid shrink-0 gap-3 lg:grid-cols-2">
        <Group title="Today">
          <Stat label="Bookings" value={t.bookings} hint={`${tomorrowCount} tomorrow`} dot="bg-plum" />
          <Stat label="Waiting" value={t.upcoming} hint={due ? `${due} due now` : "none due"} dot="bg-gold" />
          <Stat label="Seen" value={t.seen} hint={`${pct}% done`} dot="bg-ok" />
        </Group>
        <Group title={month}>
          <Stat label="Bookings" value={m.bookings} hint="so far" dot="bg-plum" />
          <Stat label="Seen" value={m.seen} hint={`${seenPct}% of bookings`} dot="bg-ok" />
          <Stat label="Missed" value={m.cancelled + m.noShow} hint={`${m.cancelled} cancelled · ${m.noShow} no-show`} dot="bg-danger" />
        </Group>
      </div>

      <div className="grid items-start gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-stretch">
        {/* Today's timeline */}
        <Card className="lg:flex lg:min-h-0 lg:flex-col">
          <CardTitle
            aside={
              <Link href="/admin/appointments" className="text-[0.82rem] font-semibold text-plum hover:underline">
                Open list
              </Link>
            }
          >
            <span className="inline-flex items-center gap-2">
              Today’s patients
              <span className="rounded-full bg-cream px-2 py-0.5 text-[0.72rem] font-semibold text-muted ring-1 ring-line">{todayList.length}</span>
            </span>
          </CardTitle>
          {todayList.length === 0 ? (
            <div className="grid place-items-center gap-2 px-5 py-12 text-center">
              <span className="grid size-12 place-items-center rounded-full bg-blush-light text-plum">
                <Icon name="calendar" size={20} />
              </span>
              <p className="text-[0.9rem] text-muted">No bookings today.</p>
            </div>
          ) : (
            <Timeline items={todayList} nowMin={nowMin} rx={rx} />
          )}
        </Card>

        <div className="flex flex-col gap-4 lg:min-h-0 lg:overflow-y-auto">
          {/* Last 7 days */}
          <Card className="shrink-0 lg:flex lg:min-h-[15rem] lg:flex-1 lg:flex-col">
            <CardTitle aside={<span className="text-[0.78rem] text-muted">{weekTotal} bookings</span>}>Last 7 days</CardTitle>
            <div className="px-5 pt-4 pb-3 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
              <div className="flex h-28 items-end gap-2 lg:h-auto lg:min-h-24 lg:flex-1">
                {week.map((d) => {
                  const isToday = d.date === today;
                  return (
                    <div
                      key={d.date}
                      className="group flex h-full flex-1 flex-col items-center justify-end gap-1"
                      title={`${formatDateShort(d.date)}: ${d.n} bookings${money ? `, ${formatMoney(d.online)} online` : ""}`}
                    >
                      <span className={`text-[0.72rem] font-bold tabular-nums ${isToday ? "text-plum" : "text-muted"}`}>{d.n || ""}</span>
                      <span
                        className={`w-full max-w-9 rounded-t-md transition-all ${isToday ? "bg-plum" : "bg-rose group-hover:bg-plum/60"}`}
                        style={{ height: `${Math.max(d.n ? 6 : 2, (d.n / weekMax) * 100)}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-1.5 flex gap-2 border-t border-line pt-1.5">
                {week.map((d) => (
                  <span key={d.date} className={`flex-1 text-center text-[0.68rem] font-semibold ${d.date === today ? "text-plum" : "text-muted"}`}>
                    {d.date === today ? "Today" : new Date(`${d.date}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" })}
                  </span>
                ))}
              </div>
            </div>
          </Card>

          {upcomingChanges.length > 0 && (
            <Card className="shrink-0">
              <CardTitle>Coming changes to hours</CardTitle>
              <ul className="divide-y divide-line">
                {upcomingChanges.map((e) => (
                  <li key={e.date} className="flex items-center gap-3 px-5 py-2.5 text-[0.86rem]">
                    <span
                      className={`grid size-9 shrink-0 place-items-center rounded-xl text-center leading-none ${e.type === "HOLIDAY" ? "bg-[#F6E3E5] text-danger" : "bg-gold-soft text-gold-ink"}`}
                    >
                      <span>
                        <span className="block text-[0.95rem] font-bold">{Number(e.date.slice(8))}</span>
                        <span className="block text-[0.56rem] font-bold uppercase">
                          {new Date(`${e.date}T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" })}
                        </span>
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{e.label}</span>
                      <span className="block text-[0.76rem] text-muted">{formatDateShort(e.date)}</span>
                    </span>
                    <span className={`text-[0.76rem] font-semibold whitespace-nowrap ${e.type === "HOLIDAY" ? "text-danger" : "text-warn"}`}>
                      {e.type === "HOLIDAY" ? "Closed" : formatRanges(e.ranges ?? [])}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

const OFF = new Set(["CANCELLED", "REFUND_PENDING", "REFUNDED", "EXPIRED", "FAILED", "NO_SHOW"]);

/** Today's patients, latest time first. */
function Timeline({ items, nowMin, rx }: { items: AppointmentRecord[]; nowMin: number; rx: boolean }) {
  // The "now" line sits before the first booking that has already started.
  const nowAt = items.findIndex((a) => toMinutes(a.startTime) <= nowMin);
  // "Next" is the earliest patient still waiting, which is the last waiting one in this list.
  let nextIdx = -1;
  items.forEach((x, i) => {
    if (WAITING.has(x.status)) nextIdx = i;
  });
  const nowLine = (
    <li aria-label="Now" className="relative flex items-center gap-3 px-5 py-1">
      <span className="w-[4.6rem] shrink-0 text-right text-[0.7rem] font-bold tracking-wide text-danger uppercase">Now</span>
      <span className="relative z-10 size-2.5 shrink-0 rounded-full bg-danger ring-4 ring-[#F6E3E5]" />
      <span className="h-px flex-1 bg-danger/50" />
    </li>
  );
  return (
    <ol className="relative max-h-[36rem] overflow-y-auto py-2 lg:max-h-none lg:min-h-0 lg:flex-1">
      <span aria-hidden className="absolute top-0 bottom-0 left-[6.95rem] w-px bg-line" />
      {items.map((a, i) => {
        const waiting = WAITING.has(a.status);
        const doneRow = a.status === "COMPLETED";
        const off = OFF.has(a.status);
        const isNext = i === nextIdx;
        const dot = doneRow ? "bg-ok text-white" : isNext ? "bg-plum ring-4 ring-plum/15" : waiting ? "bg-paper ring-2 ring-gold" : "bg-line";
        return (
          <Fragment key={a.id}>
            {i === nowAt && nowLine}
            <li>
              <Link
                href={`/admin/appointments/${a.id}`}
                className={`relative flex items-center gap-3 px-5 py-2 transition hover:bg-blush/35 ${isNext ? "bg-blush/30" : doneRow ? "bg-[#EEF6F0]" : ""} ${off ? "opacity-55" : ""}`}
              >
                <span className={`w-[4.6rem] shrink-0 text-right text-[0.8rem] tabular-nums ${isNext ? "font-bold text-plum" : "text-ink-soft"}`}>
                  {formatTime12(a.startTime)}
                </span>
                <span className={`relative z-10 grid size-3.5 shrink-0 place-items-center rounded-full ${dot}`}>
                  {doneRow && <Icon name="check" size={9} />}
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className={`block truncate text-[0.9rem] font-semibold ${off ? "line-through decoration-muted/50" : ""}`}>
                    {a.patient.patientName}
                    <span className="ml-1.5 text-[0.74rem] font-normal text-muted">
                      {a.patient.age}
                      {a.patient.gender ? ` · ${GENDER_LABELS[a.patient.gender][0]}` : ""}
                    </span>
                  </span>
                  <span className="block truncate text-[0.74rem] text-muted">{a.visitReason ? VISIT_REASON_LABELS[a.visitReason] : "Consultation"}</span>
                </span>
                {rx && waiting && (
                  <span
                    className={`hidden rounded-full px-2 py-0.5 text-[0.68rem] font-semibold sm:inline ${hasVitals(a.prescription) ? "bg-[#e3f1e8] text-ok" : "bg-gold-soft text-gold-ink"}`}
                  >
                    {hasVitals(a.prescription) ? "Vitals ✓" : "Vitals"}
                  </span>
                )}
                {rx && doneRow && isPrescribed(a.prescription) && (
                  <span className="hidden rounded-full bg-cream px-2 py-0.5 text-[0.68rem] font-semibold text-plum ring-1 ring-line sm:inline">℞ done</span>
                )}
                <StatusBadge status={displayStatus(a)} small />
              </Link>
            </li>
          </Fragment>
        );
      })}
      {nowAt === -1 && nowLine}
    </ol>
  );
}

/** Small progress ring: share of today's bookings that are done. */
function Ring({ pct, label }: { pct: number; label: string }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-3" title={`${pct}% of today's bookings done`}>
      <svg viewBox="0 0 64 64" className="size-16 -rotate-90" aria-hidden>
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" className="stroke-cream/12" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          className="stroke-gold"
          strokeDasharray={c}
          strokeDashoffset={c - (c * pct) / 100}
        />
      </svg>
      <span className="leading-tight">
        <span className="block text-[1.25rem] font-bold tabular-nums">{pct}%</span>
        <span className="block text-[0.74rem] text-cream/60">{label} seen</span>
      </span>
    </div>
  );
}

/** One slim card per period: a small label, then three numbers side by side. */
function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex items-stretch overflow-hidden rounded-2xl bg-paper ring-1 ring-line">
      <h2 className="flex w-[6.25rem] shrink-0 items-center justify-center bg-blush-light/60 px-3 text-center text-[0.64rem] font-bold tracking-[0.12em] text-plum uppercase">
        {title}
      </h2>
      <div className="grid flex-1 grid-cols-3 divide-x divide-line">{children}</div>
    </section>
  );
}

function Stat({ label, value, hint, dot }: { label: string; value: number; hint: string; dot: string }) {
  return (
    <div className="group relative min-w-0 px-3.5 py-2 transition hover:bg-blush/20" title={hint}>
      <span aria-hidden className={`absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-r-full ${dot}`} />
      <p className="flex items-baseline gap-1.5">
        <span className="text-[1.25rem] leading-tight font-bold tracking-[-0.02em] text-plum-deep tabular-nums">{value}</span>
        <span className="truncate text-[0.76rem] font-semibold text-ink-soft">{label}</span>
      </p>
      <p className="truncate text-[0.68rem] text-muted">{hint}</p>
    </div>
  );
}
