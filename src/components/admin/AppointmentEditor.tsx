"use client";

import Link from "next/link";
import { useState } from "react";
import type { AdminAppointment } from "@/core/admin/service";
import { PAYMENT_STATUS_LABELS } from "@/core/booking/status";
import { formatDateLong, formatTime12 } from "@/core/booking/time";
import {
  balanceDue,
  displayStatus,
  formatMoney,
  GENDER_LABELS,
  GENDERS,
  isCentrePayment,
  isOfflineBooking,
  paidAtCentre,
  paidOnline,
  PAY_MODE_LABELS,
  VISIT_REASON_LABELS,
} from "@/core/domain";
import { Icon } from "@/components/ui/Icon";
import type { PreviousVisit } from "@/core/admin/visits";
import { PrescriptionEditor, VitalsEditor } from "./PrescriptionEditor";
import { PreviousVisits } from "./PreviousVisits";
import { Card, CardTitle, StatusBadge } from "./ui";
import { PrintSlipButton } from "./PrintSlipButton";
import { cleanPhone, PHONE_INPUT } from "@/lib/phone";
import { demoFetch } from "@/demo/api";
import { refreshDemo } from "@/demo/store";

type ApiError = {
  error?: { message?: string; fields?: Record<string, string> };
};

async function send(url: string, method: string, body: unknown) {
  const res = await demoFetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as ApiError;
  if (res.status === 401) window.location.href = "/admin/login";
  return { ok: res.ok, data };
}

const fmtDateTime = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "Asia/Kolkata",
      })
    : "—";

export interface EditorPerms {
  edit: boolean;
  /** Print the booking slip (Admin, Front desk). */
  print: boolean;
  rxView: boolean;
  /** Nurse's part: vitals, complaints, diagnosis. */
  rxVitals: boolean;
  /** Doctor's part: medicines, tests, advice, follow-up. */
  rxWrite: boolean;
  /** Print the prescription (Admin, Doctor, Front desk; not Jr. Doctor). */
  rxPrint: boolean;
}

export function AppointmentEditor({
  appointment: a,
  today,
  perms,
  previous,
  lockedNote,
}: {
  appointment: AdminAppointment;
  today: string;
  perms: EditorPerms;
  /** Earlier visits of the same patient, newest first. */
  previous: PreviousVisit[];
  /** Shown when the visit is completed and this role may no longer change it. */
  lockedNote?: string;
}) {
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  const done = (text: string) => {
    setFlash({ ok: true, text });
    refreshDemo();
  };
  const fail = (text?: string) =>
    setFlash({
      ok: false,
      text: text ?? "Something went wrong. Please try again.",
    });

  const paid = paidOnline(a);
  const atCentre = paidAtCentre(a);
  const due = balanceDue(a);
  const money = (p: number) => formatMoney(p, a.currency);

  return (
    <div className="grid gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href={`/admin/appointments?date=${a.date}`}
            className="inline-flex items-center gap-1.5 text-[0.84rem] font-semibold text-plum hover:underline"
          >
            <Icon name="arrowLeft" size={14} /> Appointments on{" "}
            {formatDateLong(a.date)}
          </Link>
          <h1 className="mt-2 text-[1.6rem] leading-tight font-bold tracking-[-0.02em] text-plum-deep">
            {a.patient.patientName}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2.5 text-[0.86rem] text-muted">
            <span className="rounded-md bg-plum-deep px-2 py-0.5 font-mono text-[0.8rem] tracking-wider text-cream">
              {a.reference}
            </span>
            <StatusBadge status={displayStatus(a)} />
            <span>Booked {fmtDateTime(a.createdAt)}</span>
          </div>
        </div>
        {perms.print && (
          <PrintSlipButton id={a.id} iconSize={18} className="btn btn-plum !min-h-9 !px-4 !py-1 !text-[0.8rem]" />
        )}
      </div>

      {lockedNote && (
        <p className="flex items-center gap-2 rounded-xl bg-gold-soft px-4 py-2.5 text-[0.86rem] font-medium text-gold-ink">
          <Icon name="lock" size={16} /> {lockedNote}
        </p>
      )}

      {flash && (
        <p
          role="status"
          className={`rounded-xl px-4 py-2.5 text-[0.88rem] font-medium ${flash.ok ? "bg-[#E4F1E8] text-ok" : "bg-[#F6E3E5] text-danger"}`}
        >
          {flash.text}
        </p>
      )}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid gap-4">
          {perms.rxView && (
            <VitalsEditor
              key={`v-${a.prescription?.updatedAt ?? "new"}`}
              a={a}
              canEdit={perms.rxVitals}
            />
          )}
          {perms.rxView && (
            <PrescriptionEditor
              key={`rx-${a.prescription?.updatedAt ?? "new"}`}
              a={a}
              today={today}
              canWrite={perms.rxWrite}
              canPrint={perms.rxPrint}
            />
          )}
          <PreviousVisits
            visits={previous}
            currentDate={a.date}
            rxView={perms.rxView}
            rxPrint={perms.rxPrint}
          />
        </div>

        {/* Right column. On narrow screens it comes first so the appointment and patient are at the top. */}
        <div className="order-first grid gap-4 xl:order-none">
          <PatientForm a={a} canEdit={perms.edit} onDone={done} onFail={fail} />

          <Card>
            <CardTitle>Payment</CardTitle>
            <dl className="grid gap-1.5 border-b border-line px-5 py-3 text-[0.86rem]">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Consultation fee</dt>
                <dd className="font-semibold tabular-nums">
                  {money(a.consultationFee)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Paid online</dt>
                <dd className="font-semibold text-ok tabular-nums">
                  {money(paid)}
                </dd>
              </div>
              {atCentre > 0 && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Paid at the centre</dt>
                  <dd className="font-semibold text-ok tabular-nums">{money(atCentre)}</dd>
                </div>
              )}
              <div className="flex justify-between gap-3 border-t border-dashed border-line pt-1.5">
                <dt className="font-semibold">{due > 0 ? "Balance due at the centre" : "Fully paid"}</dt>
                <dd className={`font-bold tabular-nums ${due > 0 ? "text-plum-deep" : "text-ok"}`}>
                  {money(due)}
                </dd>
              </div>
            </dl>
            {isOfflineBooking(a) && (
              <div className="grid gap-0.5 px-5 py-2.5 text-[0.84rem]">
                <span className="flex items-center justify-between gap-3">
                  <span className="font-semibold">Transaction</span>
                  <span className="rounded-full bg-gold-soft px-2 py-0.5 text-[0.7rem] font-bold tracking-wide text-gold-ink uppercase">
                    Offline
                  </span>
                </span>
                <span className="text-[0.76rem] text-muted">
                  Booked at the centre. No online payment, so no transaction ID; the full fee is paid at the centre.
                </span>
              </div>
            )}
            {a.payments.length > 0 && (
              <ul className="divide-y divide-line border-t border-line">
                {a.payments.map((p) => (
                  <li
                    key={p.id}
                    className="grid gap-0.5 px-5 py-2.5 text-[0.84rem]"
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="font-semibold">{money(p.amount)}</span>
                      <span
                        className={`font-semibold ${p.status === "PAID" ? "text-ok" : p.status === "FAILED" ? "text-danger" : "text-warn"}`}
                      >
                        {PAYMENT_STATUS_LABELS[p.status]}
                      </span>
                    </span>
                    <span className="font-mono text-[0.76rem] break-all text-muted">
                      {isCentrePayment(p) ? (p.transactionNo ? `UPI txn ${p.transactionNo}` : p.providerOrderId) : (p.providerPaymentId ?? p.providerOrderId)}
                    </span>
                    <span className="text-[0.76rem] text-muted">
                      {isCentrePayment(p) ? `At centre · ${PAY_MODE_LABELS[p.providerPaymentId ?? ''] ?? p.providerPaymentId}` : p.provider} · {fmtDateTime(p.paidAt ?? p.createdAt)}
                      {p.failureReason ? ` · ${p.failureReason}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function Info({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-[0.72rem] text-muted">{label}</dt>
      <dd className="text-[0.88rem] leading-snug font-semibold">{children}</dd>
    </div>
  );
}

type Handlers = {
  onDone: (text: string) => void;
  onFail: (text?: string) => void;
};

/** Right column: an Appointment card (date, time, visit), then Patient details (editable with bookings.edit). */
function PatientForm({
  a,
  canEdit,
  onDone,
  onFail,
}: { a: AdminAppointment; canEdit: boolean } & Handlers) {
  const [v, setV] = useState({
    patientName: a.patient.patientName,
    age: String(a.patient.age),
    gender: a.patient.gender ?? "",
    contactNumber: a.patient.contactNumber,
    email: a.patient.email ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set =
    (k: keyof typeof v) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >,
    ) =>
      setV((s) => ({ ...s, [k]: e.target.value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    const { ok, data } = await send(
      `/api/admin/appointments/${a.id}`,
      "PATCH",
      {
        ...v,
        age: Number(v.age),
        gender: v.gender || undefined,
      },
    );
    setBusy(false);
    if (ok) return onDone("Patient details saved.");
    setErrors(data.error?.fields ?? {});
    onFail(data.error?.message);
  }

  const err = (k: string) =>
    errors[k] && (
      <p className="mt-1 text-[0.74rem] font-medium text-danger">{errors[k]}</p>
    );
  const lbl = "label !mb-1 !text-[0.74rem] !text-muted";
  const fld = "field !min-h-9 !px-2.5 !py-1 !text-[0.86rem]";

  return (
    <>
      <Card>
        <CardTitle>Appointment</CardTitle>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 px-5 py-3.5">
          <div className="col-span-2">
            <Info label="Date">{formatDateLong(a.date)}</Info>
          </div>
          <Info label="Time">
            {formatTime12(a.startTime)} – {formatTime12(a.endTime)}
          </Info>
          <Info label="Visit">
            {a.visitReason ? VISIT_REASON_LABELS[a.visitReason] : "Consultation"}
          </Info>
        </dl>
      </Card>

      <Card>
        <CardTitle
          aside={
            canEdit && (
              <button
                type="submit"
                form="patient-form"
                disabled={busy}
                className="btn btn-plum !min-h-8 !px-3 !py-0.5 !text-[0.78rem]"
              >
                {busy ? "Saving…" : "Save"}
              </button>
            )
          }
        >
          Patient details
        </CardTitle>
        {!canEdit ? (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 px-5 py-3.5">
            <div className="col-span-2">
              <Info label="Name">{a.patient.patientName}</Info>
            </div>
            <Info label="Age / gender">
              {a.patient.age} yrs
              {a.patient.gender ? ` · ${GENDER_LABELS[a.patient.gender]}` : ""}
            </Info>
            <Info label="Mobile">{a.patient.contactNumber}</Info>
            {a.patient.email && (
              <div className="col-span-2">
                <Info label="Email">{a.patient.email}</Info>
              </div>
            )}
          </dl>
        ) : (
          <form
            id="patient-form"
            onSubmit={save}
            className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 gap-y-3 px-5 py-4"
            noValidate
          >
            <div className="col-span-2">
              <label htmlFor="p-name" className={lbl}>
                Full name
              </label>
              <input
                id="p-name"
                value={v.patientName}
                onChange={set("patientName")}
                className={fld}
              />
              {err("patientName")}
            </div>
            <div>
              <label htmlFor="p-age" className={lbl}>
                Age
              </label>
              <input
                id="p-age"
                type="number"
                min={0}
                max={120}
                value={v.age}
                onChange={set("age")}
                className={fld}
              />
              {err("age")}
            </div>
            <div>
              <label htmlFor="p-gender" className={lbl}>
                Gender
              </label>
              <select
                id="p-gender"
                value={v.gender}
                onChange={set("gender")}
                className={fld}
              >
                <option value="">Not given</option>
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {GENDER_LABELS[g]}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label htmlFor="p-phone" className={lbl}>
                Mobile
              </label>
              <input
                id="p-phone"
                {...PHONE_INPUT}
                value={v.contactNumber}
                onChange={(e) => setV((s) => ({ ...s, contactNumber: cleanPhone(e.target.value) }))}
                className={fld}
              />
              {err("contactNumber")}
            </div>
            <div className="col-span-2">
              <label htmlFor="p-email" className={lbl}>
                Email
              </label>
              <input
                id="p-email"
                type="email"
                value={v.email}
                onChange={set("email")}
                className={fld}
              />
              {err("email")}
            </div>
          </form>
        )}
      </Card>
    </>
  );
}

