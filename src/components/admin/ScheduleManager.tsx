"use client";

import { useCallback, useEffect, useState } from "react";
import { DateField } from "@/components/ui/DateField";
import { Icon } from "@/components/ui/Icon";
import type { DayAvailability } from "@/core/booking/slots";
import {
  formatDateLong,
  formatDateShort,
  formatTime12,
} from "@/core/booking/time";
import type { ScheduleException } from "@/core/domain";
import type { NoticeRecord, NoticeTone } from '@/data';
import { ConfirmDialog, type ConfirmRequest } from "./ConfirmDialog";
import { Card, CardTitle } from "./ui";
import { demoFetch } from "@/demo/api";
import { refreshDemo } from "@/demo/store";

type Upcoming = ScheduleException & { editable: boolean };
type NoticeRow = NoticeRecord & { editable: boolean };

const TONES: { value: NoticeTone; label: string; chip: string }[] = [
  { value: "info", label: "Info", chip: "bg-blush-light text-ink-soft" },
  { value: "alert", label: "Important", chip: "bg-[#F6E3E5] text-danger" },
  { value: "celebrate", label: "Good news", chip: "bg-[#E4F1E8] text-ok" },
];
type ApiErr = { error?: { message?: string } };

async function send(url: string, method: string, body?: unknown) {
  const res = await demoFetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await res.json().catch(() => ({}))) as ApiErr;
  return { ok: res.ok, message: data.error?.message };
}

export function ScheduleManager({
  today,
  upcoming,
  notices,
}: {
  today: string;
  upcoming: Upcoming[];
  notices: NoticeRow[];
}) {
  return (
    <div className="grid gap-4">
      <DayChanges today={today} upcoming={upcoming} notices={notices} />
      <SlotBlocker today={today} />
    </div>
  );
}

function DayChanges({
  today,
  upcoming,
  notices,
}: {
  today: string;
  upcoming: Upcoming[];
  notices: NoticeRow[];
}) {
  const [type, setType] = useState<"HOLIDAY" | "SPECIAL_HOURS" | "NOTICE">(
    "HOLIDAY",
  );
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [ask, setAsk] = useState<ConfirmRequest | null>(null);

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setBusy(true);
    if (type === "NOTICE") {
      const r = await send("/api/admin/notices", "POST", {
        message: f.get("message"),
        tone: f.get("tone"),
        startsOn: f.get("startsOn"),
        endsOn: f.get("endsOn"),
      });
      setBusy(false);
      if (!r.ok)
        return setMsg({ ok: false, text: r.message ?? "Could not save." });
      form.reset();
      setMsg({
        ok: true,
        text: "Notice added. It shows at the top of the website on those dates.",
      });
      return refreshDemo();
    }
    const r = await send("/api/admin/schedule", "POST", {
      date: f.get("date"),
      type,
      label: f.get("label"),
      start: type === "SPECIAL_HOURS" ? f.get("start") : undefined,
      end: type === "SPECIAL_HOURS" ? f.get("end") : undefined,
    });
    setBusy(false);
    if (!r.ok)
      return setMsg({ ok: false, text: r.message ?? "Could not save." });
    e.currentTarget?.reset();
    setMsg({ ok: true, text: "Saved. The booking calendar is updated." });
    refreshDemo();
  }

  function remove(date: string) {
    setAsk({
      title: `Remove the change for ${formatDateLong(date)}?`,
      body: "Normal hours will apply again on that day.",
      yes: "Yes, remove",
      danger: true,
      onYes: () => void doRemove(date),
    });
  }

  function removeNotice(n: NoticeRow) {
    setAsk({
      title: "Remove this notice?",
      body: `“${n.message}” will no longer show on the website.`,
      yes: "Yes, remove",
      danger: true,
      onYes: async () => {
        const r = await send(
          `/api/admin/notices?id=${encodeURIComponent(n.id)}`,
          "DELETE",
        );
        setMsg(
          r.ok
            ? { ok: true, text: "Notice removed." }
            : { ok: false, text: r.message ?? "Could not remove." },
        );
        refreshDemo();
      },
    });
  }

  async function doRemove(date: string) {
    const r = await send(`/api/admin/schedule?date=${date}`, "DELETE");
    setMsg(
      r.ok
        ? { ok: true, text: "Removed. Normal hours apply again." }
        : { ok: false, text: r.message ?? "Could not remove." },
    );
    refreshDemo();
  }

  const fieldCls = "field !min-h-9 !py-1 text-[0.86rem]";
  return (
    <Card>
      {/* Title row with a segmented tab switch on the right. */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
        <h2 className="text-[0.98rem] font-bold text-plum-deep">
          {type === "NOTICE"
            ? "Website notices"
            : "Closed days & special hours"}
        </h2>
        <div
          role="tablist"
          aria-label="Type of change"
          className="inline-flex rounded-lg bg-blush-light/80 p-0.5"
        >
          {(
            [
              ["HOLIDAY", "Closed day"],
              ["SPECIAL_HOURS", "Special hours"],
              ["NOTICE", "Notice"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={type === k}
              onClick={() => {
                setType(k);
                setMsg(null);
              }}
              className={`rounded-md px-3 py-1 text-[0.8rem] font-semibold transition ${
                type === k
                  ? "bg-paper text-plum-deep shadow-[0_1px_3px_rgb(46_21_48/0.18)]"
                  : "text-muted hover:text-plum"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* One-line form on wide screens. */}
      <form
        key={type}
        onSubmit={add}
        className="flex flex-wrap items-end gap-2.5 border-b border-line bg-cream/40 px-5 py-3"
      >
        {type === "NOTICE" ? (
          <>
            <div className="min-w-[14rem] flex-1">
              <label
                htmlFor="nt-message"
                className="label !mb-1 !text-[0.74rem] !text-muted"
              >
                Notice (shown at the top of the website)
              </label>
              <input
                id="nt-message"
                name="message"
                required
                minLength={5}
                maxLength={120}
                placeholder="e.g. Doctor on leave 2–4 Dec; bookings reopen on 5 Dec."
                className={fieldCls}
              />
            </div>
            <div className="w-[7.8rem]">
              <label
                htmlFor="nt-tone"
                className="label !mb-1 !text-[0.74rem] !text-muted"
              >
                Type
              </label>
              <select
                id="nt-tone"
                name="tone"
                defaultValue="info"
                className={fieldCls}
              >
                {TONES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-[9.5rem]">
              <label
                htmlFor="nt-from"
                className="label !mb-1 !text-[0.74rem] !text-muted"
              >
                From
              </label>
              <DateField id="nt-from" name="startsOn" min={today} defaultValue={today} required className="!min-h-9 !py-1 !text-[0.86rem]" />
            </div>
            <div className="w-[9.5rem]">
              <label
                htmlFor="nt-until"
                className="label !mb-1 !text-[0.74rem] !text-muted"
              >
                Until <span className="font-normal">(optional)</span>
              </label>
              <DateField id="nt-until" name="endsOn" min={today} placeholder="No end date" className="!min-h-9 !py-1 !text-[0.86rem]" />
            </div>
          </>
        ) : (
          <>
            <div className="w-[9.5rem]">
              <label
                htmlFor="ex-date"
                className="label !mb-1 !text-[0.74rem] !text-muted"
              >
                Date
              </label>
              <DateField id="ex-date" name="date" min={today} required className="!min-h-9 !py-1 !text-[0.86rem]" />
            </div>
            <div className="min-w-[12rem] flex-1">
              <label
                htmlFor="ex-label"
                className="label !mb-1 !text-[0.74rem] !text-muted"
              >
                Reason (shown to patients)
              </label>
              <input
                id="ex-label"
                name="label"
                required
                minLength={2}
                maxLength={60}
                placeholder={
                  type === "HOLIDAY"
                    ? "e.g. Durga Puja"
                    : "e.g. Doctor at a conference"
                }
                className={fieldCls}
              />
            </div>
            {type === "SPECIAL_HOURS" && (
              <>
                <div className="w-[7.2rem]">
                  <label
                    htmlFor="ex-start"
                    className="label !mb-1 !text-[0.74rem] !text-muted"
                  >
                    Opens
                  </label>
                  <input
                    id="ex-start"
                    name="start"
                    type="time"
                    required
                    defaultValue="10:00"
                    className={fieldCls}
                  />
                </div>
                <div className="w-[7.2rem]">
                  <label
                    htmlFor="ex-end"
                    className="label !mb-1 !text-[0.74rem] !text-muted"
                  >
                    Closes
                  </label>
                  <input
                    id="ex-end"
                    name="end"
                    type="time"
                    required
                    defaultValue="13:00"
                    className={fieldCls}
                  />
                </div>
              </>
            )}
          </>
        )}
        <button
          type="submit"
          disabled={busy}
          className="btn btn-plum !min-h-9 !px-4 !text-[0.84rem]"
        >
          <Icon name="plus" size={15} />{" "}
          {busy
            ? "Saving…"
            : type === "NOTICE"
              ? "Add notice"
              : type === "HOLIDAY"
                ? "Close day"
                : "Save hours"}
        </button>
        {msg && (
          <p
            className={`w-full text-[0.8rem] font-medium ${msg.ok ? "text-ok" : "text-danger"}`}
          >
            {msg.text}
          </p>
        )}
      </form>

      {type === "NOTICE" ? (
        <NoticeList notices={notices} today={today} onRemove={removeNotice} />
      ) : upcoming.length === 0 ? (
        <p className="px-5 py-5 text-[0.86rem] text-muted">
          No closed days or special hours coming up.
        </p>
      ) : (
        <ul className="divide-y divide-line">
          {upcoming.map((e) => {
            const [, , dd] = e.date.split("-");
            const month = new Date(`${e.date}T00:00:00Z`).toLocaleString(
              "en-IN",
              { month: "short", timeZone: "UTC" },
            );
            const closed = e.type === "HOLIDAY";
            return (
              <li key={e.date} className="flex items-center gap-3 px-5 py-2">
                <span
                  className="grid w-10 shrink-0 place-items-center rounded-md bg-blush-light py-0.5 leading-none"
                  aria-hidden="true"
                >
                  <span className="text-[0.95rem] font-bold text-plum-deep">
                    {Number(dd)}
                  </span>
                  <span className="text-[0.6rem] font-semibold tracking-wide text-muted uppercase">
                    {month}
                  </span>
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-[0.86rem] font-semibold">
                    {e.label}
                  </span>
                  <span className="block truncate text-[0.74rem] text-muted">
                    {formatDateLong(e.date)}
                  </span>
                </span>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[0.72rem] font-semibold ${closed ? "bg-[#F6E3E5] text-danger" : "bg-gold-soft text-warn"}`}
                >
                  {closed
                    ? "Closed"
                    : (e.ranges ?? [])
                        .map(
                          (r) =>
                            `${formatTime12(r.start)}–${formatTime12(r.end)}`,
                        )
                        .join(", ")}
                </span>
                {e.editable ? (
                  <button
                    type="button"
                    onClick={() => remove(e.date)}
                    className="w-[4.5rem] shrink-0 rounded-md py-1 text-[0.76rem] font-semibold text-danger ring-1 ring-line hover:bg-[#F6E3E5]"
                  >
                    Remove
                  </button>
                ) : (
                  <span
                    className="w-[4.5rem] shrink-0 text-center text-[0.7rem] text-muted"
                    title="Set in the website settings; it can't be removed here"
                  >
                    Website
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <ConfirmDialog request={ask} onClose={() => setAsk(null)} />
    </Card>
  );
}

function NoticeList({
  notices,
  today,
  onRemove,
}: {
  notices: NoticeRow[];
  today: string;
  onRemove: (n: NoticeRow) => void;
}) {
  if (notices.length === 0)
    return (
      <p className="px-5 py-5 text-[0.86rem] text-muted">No notices yet.</p>
    );
  const when = (n: NoticeRow) =>
    !n.startsOn && !n.endsOn
      ? "Always shown"
      : `${n.startsOn ? formatDateShort(n.startsOn) : "Now"} – ${n.endsOn ? formatDateShort(n.endsOn) : "until removed"}`;
  return (
    <ul className="divide-y divide-line">
      {notices.map((n) => {
        const tone =
          TONES.find((t) => t.value === (n.tone ?? "info")) ?? TONES[0]!;
        const ended = !!n.endsOn && n.endsOn < today;
        const later = !!n.startsOn && n.startsOn > today;
        return (
          <li
            key={n.id}
            className={`flex items-center gap-3 px-5 py-2 ${ended ? "opacity-55" : ""}`}
          >
            <span
              className={`w-[5.4rem] shrink-0 rounded-full px-2 py-0.5 text-center text-[0.7rem] font-semibold ${tone.chip}`}
            >
              {tone.label}
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span
                className="block truncate text-[0.86rem] font-semibold"
                title={n.message}
              >
                {n.message}
              </span>
              <span className="block truncate text-[0.74rem] text-muted">
                {when(n)}
                {ended ? " · ended" : later ? " · starts later" : ""}
              </span>
            </span>
            {n.editable ? (
              <button
                type="button"
                onClick={() => onRemove(n)}
                className="w-[4.5rem] shrink-0 rounded-md py-1 text-[0.76rem] font-semibold text-danger ring-1 ring-line hover:bg-[#F6E3E5]"
              >
                Remove
              </button>
            ) : (
              <span
                className="w-[4.5rem] shrink-0 text-center text-[0.7rem] text-muted"
                title="Built into the website; it can't be removed here"
              >
                Website
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function SlotBlocker({ today }: { today: string }) {
  const [date, setDate] = useState(today);
  const [day, setDay] = useState<DayAvailability | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async (d: string) => {
    setLoading(true);
    const res = await demoFetch(`/api/admin/slots?date=${d}`);
    setDay(res.ok ? ((await res.json()) as DayAvailability) : null);
    setLoading(false);
  }, []);
  useEffect(() => {
    void load(date);
  }, [date, load]);

  async function setBlocked(starts: string[], blocked: boolean) {
    if (starts.length === 0) return;
    setBusy(true);
    setMsg(null);
    const r = await send("/api/admin/schedule/slots", "POST", {
      date,
      starts,
      blocked,
    });
    setBusy(false);
    setMsg(
      r.ok
        ? {
            ok: true,
            text: `${starts.length} ${starts.length === 1 ? "time" : "times"} ${blocked ? "blocked" : "opened again"}.`,
          }
        : { ok: false, text: r.message ?? "Could not save." },
    );
    await load(date);
  }

  const slots = day?.slots.filter((s) => s.status !== "PAST") ?? [];
  const free = slots
    .filter((s) => s.status === "AVAILABLE" || s.status === "LIMITED")
    .map((s) => s.start);
  const blocked = slots
    .filter((s) => s.status === "UNAVAILABLE")
    .map((s) => s.start);

  return (
    <Card>
      <CardTitle
        aside={
          <div className="flex flex-wrap items-center justify-end gap-2 lg:flex-nowrap">
            <label htmlFor="blk-date" className="sr-only">
              Date
            </label>
            <DateField id="blk-date" min={today} value={date} onChange={(d) => d && setDate(d)} required className="!min-h-8 !w-[11rem] !py-0.5 !text-[0.82rem]" />
            {slots.length > 0 && (
              <>
                <button
                  type="button"
                  disabled={busy || free.length === 0}
                  onClick={() => setBlocked(free, true)}
                  className="btn btn-line !min-h-8 !px-3 !py-1 !text-[0.76rem]"
                >
                  Block all free times
                </button>
                <button
                  type="button"
                  disabled={busy || blocked.length === 0}
                  onClick={() => setBlocked(blocked, false)}
                  className="btn btn-line !min-h-8 !px-3 !py-1 !text-[0.76rem]"
                >
                  Open all blocked
                </button>
              </>
            )}
          </div>
        }
      >
        Block single times
      </CardTitle>
      <div className="grid gap-4 px-5 py-4">
        {msg && (
          <p
            className={`text-[0.84rem] font-medium ${msg.ok ? "text-ok" : "text-danger"}`}
          >
            {msg.text}
          </p>
        )}
        {loading ? (
          <p className="py-6 text-center text-[0.86rem] text-muted">
            Loading times…
          </p>
        ) : !day || !day.open ? (
          <p className="rounded-lg bg-blush/40 px-4 py-6 text-center text-[0.88rem] text-ink-soft">
            {day?.message ?? "The clinic is closed on this day."}
          </p>
        ) : slots.length === 0 ? (
          <p className="py-6 text-center text-[0.86rem] text-muted">
            No times left on this day.
          </p>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(5.6rem,1fr))] gap-2">
            {slots.map((s) => {
              const isBlocked = s.status === "UNAVAILABLE";
              const isBooked = s.status === "FULLY_BOOKED";
              return (
                <button
                  key={s.start}
                  type="button"
                  disabled={busy || isBooked}
                  aria-pressed={isBlocked}
                  onClick={() => setBlocked([s.start], !isBlocked)}
                  title={
                    isBooked
                      ? "Booked by a patient"
                      : isBlocked
                        ? "Blocked: tap to open"
                        : "Free: tap to block"
                  }
                  className={`rounded-lg px-2 py-2 text-[0.8rem] font-semibold ring-1 transition ${
                    isBooked
                      ? "cursor-not-allowed bg-plum/12 text-plum-deep ring-plum/25"
                      : isBlocked
                        ? "bg-[#F6E3E5] text-danger line-through ring-danger/30 hover:bg-[#F0D3D6]"
                        : "bg-paper text-ink ring-line hover:bg-blush/40"
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </Card>
  );
}
