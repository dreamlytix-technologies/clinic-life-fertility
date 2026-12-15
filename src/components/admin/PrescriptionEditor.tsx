"use client";

import { useState } from "react";
import { DateField } from "@/components/ui/DateField";
import { Icon } from "@/components/ui/Icon";
import { ROLE_LABELS } from "@/core/admin/roles";
import type { AdminAppointment } from "@/core/admin/service";
import { daysBetween, formatDateLong } from "@/core/booking/time";
import {
  hasVitals,
  isPrescribed,
  type Prescription,
  type PrescriptionMedicine,
  type RxPart,
} from "@/core/domain";
import { Card, CardTitle } from "./ui";
import { RX_COMMON_MEDICINES, RX_DOSES, RX_WHEN } from '@/data';
import { demoFetch } from "@/demo/api";
import { refreshDemo } from "@/demo/store";

type Row = { name: string; dose: string; when: string; duration: string };

const lbl = "label !mb-1 !text-[0.74rem] !text-muted";
const fld = "field !min-h-9 !px-2.5 !py-1 !text-[0.86rem]";
const area = `${fld} !min-h-0 resize-none`;
/** Medicine table columns: # · name · dose · when · duration · remove */
const medGrid =
  "@2xl:grid-cols-[1.5rem_minmax(0,1fr)_5.5rem_8rem_6rem_4.25rem]";
const emptyRow = (): Row => ({
  name: "",
  dose: "",
  when: "After food",
  duration: "",
});
const toRow = (m: PrescriptionMedicine): Row => ({
  name: m.name,
  dose: m.dose ?? "",
  when: m.when ?? "",
  duration: m.duration ?? "",
});

const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
const byLine = (who: Prescription["signedBy"], fallback: string) =>
  who ? `${who.name} (${ROLE_LABELS[who.role]})` : fallback;

/** Save one part of the prescription; refreshes the page on success. */
function useRxSave(id: string, part: RxPart, okText: string) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function save(body: Record<string, unknown>) {
    setBusy(true);
    setMsg(null);
    const res = await demoFetch(`/api/admin/appointments/${id}/prescription`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, part }),
    });
    setBusy(false);
    if (res.status === 401)
      return ((window.location.href = "/admin/login"), false);
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as {
        error?: { message?: string };
      };
      setMsg({ ok: false, text: data.error?.message ?? "Could not save." });
      return false;
    }
    setMsg({ ok: true, text: okText });
    refreshDemo();
    return true;
  }
  return { busy, msg, save };
}

/** Header buttons: Edit (+ extra) when viewing; Cancel + Save when editing. */
function HeaderActions(p: {
  open: boolean;
  saved: boolean;
  canEdit: boolean;
  busy: boolean;
  formId: string;
  saveLabel: string;
  onEdit: () => void;
  onCancel: () => void;
  extra?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2">
      {p.open ? (
        <>
          {p.saved && (
            <button
              type="button"
              onClick={p.onCancel}
              className="btn btn-quiet !min-h-8 !px-3 !py-0.5 !text-[0.78rem]"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            form={p.formId}
            disabled={p.busy}
            className="btn btn-plum !min-h-8 !px-3.5 !py-0.5 !text-[0.78rem]"
          >
            {p.busy ? "Saving…" : p.saved ? "Save changes" : p.saveLabel}
          </button>
        </>
      ) : (
        <>
          {p.saved && p.canEdit && (
            <button
              type="button"
              onClick={p.onEdit}
              className="btn btn-line !min-h-8 !px-3 !py-0.5 !text-[0.78rem]"
            >
              Edit
            </button>
          )}
          {p.extra}
        </>
      )}
    </div>
  );
}

function Title({
  icon,
  children,
  who,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
  who: string;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      {icon}
      {children}
      <span className="rounded-full bg-cream px-2 py-0.5 text-[0.66rem] font-semibold tracking-wide text-muted uppercase ring-1 ring-line">
        {who}
      </span>
    </span>
  );
}

function Flash({ msg }: { msg: { ok: boolean; text: string } | null }) {
  return msg ? (
    <p
      className={`mx-5 mt-3 rounded-lg px-3 py-2 text-[0.82rem] font-medium ${msg.ok ? "bg-[#E4F1E8] text-ok" : "bg-[#F6E3E5] text-danger"}`}
    >
      {msg.text}
    </p>
  ) : null;
}

/* ------------------------------------------------------------------ nurse */

/** Part 1, filled by the nurse: weight, BP, LMP, complaints, diagnosis. */
export function VitalsEditor({
  a,
  canEdit,
}: {
  a: AdminAppointment;
  canEdit: boolean;
}) {
  const rx = a.prescription;
  const saved = hasVitals(rx);
  const [open, setOpen] = useState(!saved && canEdit);
  const { busy, msg, save } = useRxSave(a.id, "vitals", "Vitals saved.");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) ?? "");
    if (
      await save({
        complaints: s("complaints"),
        diagnosis: s("diagnosis"),
        vitals: { weight: s("weight"), bp: s("bp"), lmp: s("lmp") },
      })
    )
      setOpen(false);
  }

  return (
    <Card>
      <div id="vitals" className="scroll-mt-24" />
      <CardTitle
        aside={
          <HeaderActions
            open={open}
            saved={saved}
            canEdit={canEdit}
            busy={busy}
            formId="vitals-form"
            saveLabel="Save vitals"
            onEdit={() => setOpen(true)}
            onCancel={() => setOpen(false)}
          />
        }
      >
        <Title
          icon={<Icon name="heart" size={16} className="text-gold-ink" />}
          who="Nurse"
        >
          Vitals &amp; notes
        </Title>
      </CardTitle>
      <Flash msg={msg} />

      {!saved && !canEdit ? (
        <p className="px-5 py-4 text-[0.86rem] text-muted">
          Not recorded yet. The nurse fills this in before the doctor sees the
          patient.
        </p>
      ) : saved && !open ? (
        <div className="grid gap-2.5 px-5 py-4 text-[0.86rem]">
          <dl className="grid grid-cols-3 gap-3 @container">
            <Fact label="Weight">
              {rx?.vitals?.weight
                ? `${rx.vitals.weight}${/^\d+(\.\d+)?$/.test(rx.vitals.weight) ? " kg" : ""}`
                : "—"}
            </Fact>
            <Fact label="BP">{rx?.vitals?.bp || "—"}</Fact>
            <Fact label="LMP">{rx?.vitals?.lmp || "—"}</Fact>
          </dl>
          {rx?.complaints && <Line label="Complaints">{rx.complaints}</Line>}
          {rx?.diagnosis && <Line label="Diagnosis">{rx.diagnosis}</Line>}
          {rx && (
            <p className="text-[0.72rem] text-muted">
              Recorded by {byLine(rx.recordedBy, rx.updatedBy)}
            </p>
          )}
        </div>
      ) : (
        <form
          id="vitals-form"
          onSubmit={submit}
          className="@container grid gap-3 px-5 py-4"
        >
          <div className="grid gap-x-5 gap-y-3 @2xl:grid-cols-2">
            <div className="grid grid-cols-3 gap-3">
              <Field label="Weight" htmlFor="vt-w">
                <input
                  id="vt-w"
                  name="weight"
                  defaultValue={rx?.vitals?.weight ?? ""}
                  placeholder="kg"
                  inputMode="decimal"
                  className={fld}
                />
              </Field>
              <Field label="BP" htmlFor="vt-bp">
                <input
                  id="vt-bp"
                  name="bp"
                  defaultValue={rx?.vitals?.bp ?? ""}
                  placeholder="120/80"
                  className={fld}
                />
              </Field>
              <Field label="LMP" htmlFor="vt-lmp">
                <input
                  id="vt-lmp"
                  name="lmp"
                  defaultValue={rx?.vitals?.lmp ?? ""}
                  placeholder="dd/mm"
                  className={fld}
                />
              </Field>
            </div>
            <Field label="Diagnosis" htmlFor="vt-d">
              <input
                id="vt-d"
                name="diagnosis"
                defaultValue={rx?.diagnosis ?? ""}
                placeholder="e.g. PCOS, primary infertility"
                className={fld}
              />
            </Field>
          </div>
          <Field label="Complaints" htmlFor="vt-c">
            <textarea
              id="vt-c"
              name="complaints"
              rows={2}
              defaultValue={rx?.complaints ?? a.reason ?? ""}
              placeholder="What the patient reports"
              className={area}
            />
          </Field>
        </form>
      )}
    </Card>
  );
}

/* ----------------------------------------------------------------- doctor */

/** Part 2, written by the doctor: medicines, tests, advice, follow-up. Saving it completes the visit. */
export function PrescriptionEditor({
  a,
  today,
  canWrite,
  canPrint = true,
}: {
  a: AdminAppointment;
  today: string;
  canWrite: boolean;
  /** Show the Print Rx button (not for Jr. Doctor). */
  canPrint?: boolean;
}) {
  const rx = a.prescription;
  const saved = isPrescribed(rx);
  const [rows, setRows] = useState<Row[]>(() =>
    rx?.medicines.length ? rx.medicines.map(toRow) : [emptyRow()],
  );
  const [followUp, setFollowUp] = useState(rx?.followUp ?? "");
  const [open, setOpen] = useState(!saved && canWrite);
  const { busy, msg, save } = useRxSave(
    a.id,
    "doctor",
    "Prescription saved. The visit is marked completed.",
  );

  const setRow = (i: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) ?? "");
    if (
      await save({
        medicines: rows,
        tests: s("tests"),
        advice: s("advice"),
        followUp,
      })
    )
      setOpen(false);
  }

  const print = saved && canPrint && (
    <a
      href={`/admin/rx?id=${a.id}&print=1`}
      target="_blank"
      rel="noreferrer"
      className="btn btn-plum !min-h-8 !px-3 !py-0.5 !text-[0.78rem]"
    >
      <Icon name="download" size={14} /> Print Rx
    </a>
  );

  return (
    <Card>
      <div id="prescription" className="scroll-mt-24" />
      <CardTitle
        aside={
          <HeaderActions
            open={open}
            saved={saved}
            canEdit={canWrite}
            busy={busy}
            formId="rx-form"
            saveLabel="Save prescription"
            onEdit={() => setOpen(true)}
            onCancel={() => setOpen(false)}
            extra={print}
          />
        }
      >
        <Title
          icon={
            <span className="font-display text-[1.2rem] leading-none font-bold text-gold-ink italic">
              ℞
            </span>
          }
          who="Doctor"
        >
          Prescription
        </Title>
      </CardTitle>
      <Flash msg={msg} />

      {!saved && !canWrite ? (
        <p className="px-5 py-4 text-[0.86rem] text-muted">
          No prescription yet. The doctor writes it after seeing the patient.
        </p>
      ) : saved && !open ? (
        <div className="grid gap-2 px-5 py-4 text-[0.86rem]">
          {rx!.medicines.length > 0 && (
            <ol className="grid gap-1.5">
              {rx!.medicines.map((m, i) => (
                <li key={i} className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-semibold">
                    {i + 1}. {m.name}
                  </span>
                  <span className="text-muted">
                    {[m.dose, m.when, m.duration].filter(Boolean).join(" · ")}
                  </span>
                </li>
              ))}
            </ol>
          )}
          {rx!.tests && <Line label="Tests">{rx!.tests}</Line>}
          {rx!.advice && <Line label="Advice">{rx!.advice}</Line>}
          {rx!.followUp && (
            <Line label="Follow-up">{formatDateLong(rx!.followUp)}</Line>
          )}
          <p className="text-[0.72rem] text-muted">
            Written by {byLine(rx!.signedBy, rx!.updatedBy)} ·{" "}
            {fmtWhen(rx!.updatedAt)}
          </p>
        </div>
      ) : (
        <form
          id="rx-form"
          onSubmit={submit}
          className="@container grid gap-4 px-5 py-4"
        >
          {/* Medicines */}
          <fieldset className="grid" aria-label="Medicines">
            <span className={lbl}>Medicines</span>
            <datalist id="rx-meds">
              {RX_COMMON_MEDICINES.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
            <datalist id="rx-doses">
              {RX_DOSES.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
            <div className="overflow-hidden rounded-lg ring-1 ring-line">
              <div
                className={`hidden bg-cream/60 px-2 py-1.5 text-[0.7rem] font-semibold tracking-wide text-muted uppercase @2xl:grid ${medGrid}`}
                aria-hidden
              >
                <span className="text-center">#</span>
                <span>Medicine and strength</span>
                <span>Dose</span>
                <span>When</span>
                <span>Duration</span>
                <span />
              </div>
              <ol className="divide-y divide-line">
                {rows.map((r, i) => (
                  <li
                    key={i}
                    className={`grid grid-cols-2 gap-2 px-2 py-2 @2xl:items-center ${medGrid}`}
                  >
                    <span className="hidden text-center text-[0.8rem] font-bold text-plum-deep tabular-nums @2xl:block">
                      {i + 1}
                    </span>
                    <input
                      aria-label={`Medicine ${i + 1}`}
                      list="rx-meds"
                      value={r.name}
                      onChange={(e) => setRow(i, { name: e.target.value })}
                      placeholder="e.g. Tab. Folic acid 5 mg"
                      className={`${fld} col-span-2 @2xl:col-span-1`}
                    />
                    <input
                      aria-label="Dose"
                      list="rx-doses"
                      value={r.dose}
                      onChange={(e) => setRow(i, { dose: e.target.value })}
                      placeholder="1-0-1"
                      className={fld}
                    />
                    <select
                      aria-label="When"
                      value={r.when}
                      onChange={(e) => setRow(i, { when: e.target.value })}
                      className={fld}
                    >
                      <option value="">—</option>
                      {RX_WHEN.map((w) => (
                        <option key={w}>{w}</option>
                      ))}
                    </select>
                    <input
                      aria-label="Duration"
                      value={r.duration}
                      onChange={(e) => setRow(i, { duration: e.target.value })}
                      placeholder="30 days"
                      className={fld}
                    />
                    <span className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        aria-label={`Add a medicine after ${i + 1}`}
                        title="Add medicine below"
                        onClick={() =>
                          setRows((rs) => [
                            ...rs.slice(0, i + 1),
                            emptyRow(),
                            ...rs.slice(i + 1),
                          ])
                        }
                        className="grid size-8 place-items-center rounded-md text-plum ring-1 ring-line hover:bg-blush/40"
                      >
                        <Icon name="plus" size={14} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove medicine ${i + 1}`}
                        title="Remove"
                        onClick={() =>
                          setRows((rs) =>
                            rs.length === 1
                              ? [emptyRow()]
                              : rs.filter((_, j) => j !== i),
                          )
                        }
                        className="grid size-8 place-items-center rounded-md text-muted ring-1 ring-line hover:bg-[#F6E3E5] hover:text-danger"
                      >
                        <Icon name="close" size={14} />
                      </button>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </fieldset>

          {/* Tests | Advice | Follow-up, one row */}
          <div className="grid gap-x-4 gap-y-3 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_11rem]">
            <Field label="Tests / scans advised" htmlFor="rx-t">
              <textarea
                id="rx-t"
                name="tests"
                rows={2}
                defaultValue={rx?.tests ?? ""}
                placeholder="e.g. TSH, AMH, TVS on day 2"
                className={area}
              />
            </Field>
            <Field label="Advice" htmlFor="rx-a">
              <textarea
                id="rx-a"
                name="advice"
                rows={2}
                defaultValue={rx?.advice ?? ""}
                placeholder="e.g. Walk 30 minutes daily"
                className={area}
              />
            </Field>
            <Field label="Follow-up" htmlFor="rx-f">
              <DateField id="rx-f" min={today} value={followUp} onChange={setFollowUp} align="right" placeholder="Pick a date" className="!min-h-9 !px-2.5 !py-1 !text-[0.86rem]" />
              <FollowUpHint today={today} date={followUp} />
            </Field>
          </div>
        </form>
      )}
    </Card>
  );
}

/* ---------------------------------------------------------------- helpers */

/** Under the follow-up date: how far away it is, so the doctor can check at a glance. */
function FollowUpHint({ today, date }: { today: string; date: string }) {
  if (!date) return <p className="mt-1 truncate text-[0.74rem] text-muted">Optional, if review needed</p>;
  const d = daysBetween(today, date);
  const away = d === 0 ? "Today" : d === 1 ? "Tomorrow" : d < 14 ? `In ${d} days` : d % 7 === 0 && d <= 56 ? `In ${d / 7} weeks` : d < 60 ? `In ${d} days` : `In about ${Math.round(d / 30)} months`;
  const weekday = new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "long", timeZone: "UTC" });
  return (
    <p className="mt-1 truncate text-[0.74rem] font-semibold text-ok">
      {away} · {weekday}
    </p>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={htmlFor} className={lbl}>
        {label}
      </label>
      {children}
    </div>
  );
}

function Fact({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-[0.72rem] text-muted">{label}</dt>
      <dd className="font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

function Line({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <p>
      <span className="font-semibold text-plum-deep">{label}: </span>
      <span className="whitespace-pre-line">{children}</span>
    </p>
  );
}
