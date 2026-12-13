'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { formatMoney, GENDER_LABELS, GENDERS, PAY_MODE_LABELS, PAY_MODES, VISIT_REASON_LABELS, VISIT_REASONS, type Gender, type PayMode } from '@/core/domain';
import { PHONE_INPUT, sanitizePhoneEvent } from '@/lib/phone';

/* Front desk actions on the Appointments list: "Payment" on a Confirmed card and "Add appointment" on a free slot. */

type ApiError = { error?: { message?: string; fields?: Record<string, string> } };

async function send(url: string, body: unknown) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  if (res?.ok) return { ok: true as const };
  const data = ((await res?.json().catch(() => ({}))) ?? {}) as ApiError;
  return { ok: false as const, message: data.error?.message ?? 'Something went wrong. Please try again.', fields: data.error?.fields ?? {} };
}

/** A <dialog> popup that opens with `open` and closes on Esc, backdrop click or the × button. */
function Popup({ open, onClose, busy, title, sub, wide, children }: { open: boolean; onClose: () => void; busy: boolean; title: string; sub?: React.ReactNode; wide?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => busy && e.preventDefault()}
      onClick={(e) => e.target === ref.current && !busy && onClose()}
      aria-label={title}
      className={`m-auto max-h-[calc(100dvh-2rem)] ${wide ? 'w-[min(36rem,calc(100vw-2rem))]' : 'w-[min(28rem,calc(100vw-2rem))]'} overflow-y-auto rounded-2xl bg-paper p-0 text-ink shadow-[0_30px_80px_-30px_rgb(46_21_48/0.6)] ring-1 ring-line backdrop:bg-plum-deep/45 backdrop:backdrop-blur-[2px]`}
    >
      {open && (
        <div className="grid gap-3.5 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[1.05rem] font-bold text-plum-deep">{title}</h2>
              {sub && <div className="mt-0.5 text-[0.8rem] text-muted">{sub}</div>}
            </div>
            <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-blush-light hover:text-plum">
              <Icon name="close" size={15} />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

const fld = 'field !min-h-10 !py-1.5 !text-[0.9rem]';
const lbl = 'label !mb-1 !text-[0.8rem]';
const btnGhost = 'rounded-lg px-4 py-2 text-[0.84rem] font-semibold text-ink-soft ring-1 ring-line transition hover:bg-blush-light';
const btnMain = 'rounded-lg bg-plum px-4 py-2 text-[0.84rem] font-semibold text-cream transition hover:bg-plum-deep disabled:opacity-60';

function ErrorNote({ text }: { text: string | null }) {
  return text ? (
    <p role="alert" className="flex items-start gap-2 rounded-lg bg-[#F6E3E5] px-3 py-2 text-[0.82rem] font-medium text-danger">
      <Icon name="alert" size={14} className="mt-0.5 shrink-0" /> {text}
    </p>
  ) : null;
}

/* ------------------------------------------------------------------ Payment */

export function PaymentButton(p: {
  id: string;
  patientName: string;
  age: number;
  gender?: Gender;
  contactNumber: string;
  email?: string;
  reference: string;
  currency: string;
  fee: number;
  paidOnline: number;
  paidAtCentre: number;
  due: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});
  const [mode, setMode] = useState<PayMode>('CASH');
  const money = (n: number) => formatMoney(n, p.currency);
  const err = (k: string) => fieldErr[k] && <p className="mt-1 text-[0.76rem] font-medium text-danger">{fieldErr[k]}</p>;
  const ring = (k: string) => (fieldErr[k] ? '!border-danger' : '');

  function close() {
    if (busy) return;
    setOpen(false);
    setError(null);
    setFieldErr({});
    setMode('CASH');
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    // The patient's details as checked (and maybe corrected) by the front desk; saved with the payment.
    const patient = {
      patientName: String(f.get('patientName') ?? '').trim(),
      age: Number(f.get('age')) || undefined,
      gender: String(f.get('gender') ?? '') || undefined,
      contactNumber: String(f.get('contactNumber') ?? ''),
      email: String(f.get('email') ?? '').trim(),
    };
    // Typed in rupees; amounts are kept in paise.
    const rupees = Number(f.get('amount'));
    if (!Number.isInteger(rupees) || rupees <= 0) return setFieldErr({ amount: 'Enter the amount in whole rupees' });
    const amount = rupees * 100;
    if (amount > p.due) return setFieldErr({ amount: `At most ${money(p.due)}` });
    if (mode === 'UPI' && !String(f.get('upiRef') ?? '').trim()) return setFieldErr({ upiRef: 'Enter the UPI transaction number' });
    setBusy(true);
    setError(null);
    setFieldErr({});
    const r = await send(`/api/admin/appointments/${p.id}/payment`, { amount, mode, patient, upiRef: mode === 'UPI' ? String(f.get('upiRef') ?? '').trim() : undefined });
    setBusy(false);
    if (r.ok) {
      setOpen(false);
      router.refresh();
      return;
    }
    setFieldErr(r.fields);
    setError(r.message);
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex w-full items-center justify-center gap-1.5 py-2 text-plum hover:bg-blush/40">
        <Icon name="plus" size={14} /> Payment
      </button>
      <Popup
        open={open}
        onClose={close}
        busy={busy}
        wide
        title="Take payment at the centre"
        sub={
          <>
            {p.patientName} · <span className="font-mono">{p.reference}</span>
          </>
        }
      >
        <form onSubmit={submit} noValidate className="grid gap-3.5">
          <fieldset className="grid gap-2.5 rounded-xl px-4 pt-2 pb-3.5 ring-1 ring-line">
            <legend className="px-1 text-[0.8rem] font-bold text-plum-deep">Patient details</legend>
            <p className="-mt-1 truncate text-[0.74rem] text-muted" title="Check these with the patient. Correct anything that is wrong before you record the payment.">
              Check with the patient and correct anything wrong before recording payment.
            </p>
            <div>
              <label htmlFor={`ppn-${p.id}`} className={lbl}>
                Patient name
              </label>
              <input id={`ppn-${p.id}`} name="patientName" defaultValue={p.patientName} autoComplete="off" className={`${fld} ${ring('patientName')}`} />
              {err('patientName')}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor={`page-${p.id}`} className={lbl}>
                  Age
                </label>
                <input id={`page-${p.id}`} name="age" type="number" inputMode="numeric" min={1} max={120} defaultValue={p.age} className={`${fld} ${ring('age')}`} />
                {err('age')}
              </div>
              <div>
                <label htmlFor={`pg-${p.id}`} className={lbl}>
                  Gender
                </label>
                <select id={`pg-${p.id}`} name="gender" defaultValue={p.gender ?? ''} className={`${fld} ${ring('gender')}`}>
                  {!p.gender && (
                    <option value="" disabled>
                      Choose…
                    </option>
                  )}
                  {GENDERS.map((g) => (
                    <option key={g} value={g}>
                      {GENDER_LABELS[g]}
                    </option>
                  ))}
                </select>
                {err('gender')}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor={`pm-${p.id}`} className={lbl}>
                  Mobile
                </label>
                <input id={`pm-${p.id}`} name="contactNumber" {...PHONE_INPUT} maxLength={10} defaultValue={p.contactNumber} onChange={sanitizePhoneEvent} className={`${fld} ${ring('contactNumber')}`} />
                {err('contactNumber')}
              </div>
              <div>
                <label htmlFor={`pe-${p.id}`} className={lbl}>
                  Email <span className="font-normal text-muted">(optional)</span>
                </label>
                <input id={`pe-${p.id}`} name="email" type="email" defaultValue={p.email ?? ''} className={`${fld} ${ring('email')}`} />
                {err('email')}
              </div>
            </div>
          </fieldset>

          <dl className="grid gap-1.5 rounded-xl bg-blush-light/60 px-4 py-3 text-[0.86rem]">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Consultation fee</dt>
              <dd className="font-semibold tabular-nums">{money(p.fee)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Paid online</dt>
              <dd className="font-semibold text-ok tabular-nums">{money(p.paidOnline)}</dd>
            </div>
            {p.paidAtCentre > 0 && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Already paid at the centre</dt>
                <dd className="font-semibold text-ok tabular-nums">{money(p.paidAtCentre)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-3 border-t border-dashed border-line pt-1.5">
              <dt className="font-semibold">Balance due</dt>
              <dd className="font-bold text-plum-deep tabular-nums">{money(p.due)}</dd>
            </div>
          </dl>

          {/* Amount and payment mode side by side */}
          <div className="grid grid-cols-2 items-start gap-3">
            <div>
              <label htmlFor={`amt-${p.id}`} className={lbl}>
                Amount received (₹)
              </label>
              <input id={`amt-${p.id}`} name="amount" type="number" inputMode="numeric" min={1} max={Math.floor(p.due / 100)} step={1} defaultValue={Math.floor(p.due / 100)} className={`${fld} ${fieldErr.amount ? '!border-danger' : ''}`} />
              {fieldErr.amount && <p className="mt-1 text-[0.76rem] font-medium text-danger">{fieldErr.amount}</p>}
            </div>

            <fieldset>
              <legend className={lbl}>Paid by</legend>
              <div className="grid grid-cols-2 gap-2">
                {PAY_MODES.map((m) => (
                  <label
                    key={m}
                    className={`flex min-h-10 cursor-pointer items-center justify-center rounded-lg text-[0.86rem] font-semibold ring-1 transition ${mode === m ? 'bg-plum text-cream ring-plum' : 'text-ink-soft ring-line hover:bg-blush-light'}`}
                  >
                    <input type="radio" name="mode" value={m} checked={mode === m} onChange={() => setMode(m)} className="sr-only" />
                    {PAY_MODE_LABELS[m]}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          {mode === 'UPI' && (
            <div>
              <label htmlFor={`upi-${p.id}`} className={lbl}>
                UPI transaction no.
              </label>
              <input id={`upi-${p.id}`} name="upiRef" autoComplete="off" maxLength={40} placeholder="UTR / reference no. from the UPI app" autoFocus className={`${fld} font-mono ${ring('upiRef')}`} />
              {err('upiRef')}
            </div>
          )}

          <ErrorNote text={error} />
          <div className="mt-1 flex justify-end gap-2">
            <button type="button" onClick={close} disabled={busy} className={btnGhost}>
              Cancel
            </button>
            <button type="submit" disabled={busy} className={btnMain}>
              {busy ? 'Saving…' : 'Record payment'}
            </button>
          </div>
        </form>
      </Popup>
    </>
  );
}

/* ------------------------------------------------------------------ Add appointment (free slot) */

export function FreeSlotCard({ date, slot, timeLabel, dateLabel, fee }: { date: string; slot: string; timeLabel: string; dateLabel: string; fee: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});

  function close() {
    if (busy) return;
    setOpen(false);
    setError(null);
    setFieldErr({});
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = {
      date,
      slot,
      patientName: String(f.get('patientName') ?? '').trim(),
      age: Number(f.get('age')) || undefined,
      gender: String(f.get('gender') ?? '') || undefined,
      contactNumber: String(f.get('contactNumber') ?? ''),
      email: String(f.get('email') ?? '').trim(),
      visitReason: String(f.get('visitReason') ?? '') || undefined,
      reason: String(f.get('reason') ?? '').trim(),
    };
    setBusy(true);
    setError(null);
    setFieldErr({});
    const r = await send('/api/admin/appointments', body);
    setBusy(false);
    if (r.ok) {
      setOpen(false);
      router.refresh();
      return;
    }
    setFieldErr(r.fields);
    setError(r.message);
  }

  const err = (k: string) => fieldErr[k] && <p className="mt-1 text-[0.76rem] font-medium text-danger">{fieldErr[k]}</p>;
  const ring = (k: string) => (fieldErr[k] ? '!border-danger' : '');

  return (
    <>
      <div className="flex h-full flex-col overflow-hidden rounded-2xl border-2 border-dashed border-line bg-paper/60 transition hover:border-plum/40">
        <div className="flex flex-1 flex-col gap-2 px-4 pt-3.5 pb-3">
          <div className="flex items-start justify-between gap-2">
            <span className="block text-[0.84rem] leading-none whitespace-nowrap text-plum-deep tabular-nums">{timeLabel}</span>
            <span className="rounded-full bg-[#E4F1E8] px-2 py-0.5 text-[0.68rem] font-bold text-ok">Free</span>
          </div>
          <p className="text-[0.86rem] text-muted">No one has booked this slot.</p>
        </div>
        <button type="button" onClick={() => setOpen(true)} className="flex items-center justify-center gap-1.5 border-t border-dashed border-line py-2 text-[0.78rem] font-semibold text-plum hover:bg-blush/40">
          <Icon name="plus" size={14} /> Add appointment
        </button>
      </div>

      <Popup open={open} onClose={close} busy={busy} title="Add appointment" sub={`${dateLabel} · ${timeLabel} · Confirmed, pay at the centre (${fee})`}>
        <form onSubmit={submit} noValidate className="grid gap-3">
          <div>
            <label htmlFor={`pn-${slot}`} className={lbl}>
              Patient name
            </label>
            <input id={`pn-${slot}`} name="patientName" autoComplete="off" autoFocus className={`${fld} ${ring('patientName')}`} />
            {err('patientName')}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={`age-${slot}`} className={lbl}>
                Age
              </label>
              <input id={`age-${slot}`} name="age" type="number" inputMode="numeric" min={1} max={120} className={`${fld} ${ring('age')}`} />
              {err('age')}
            </div>
            <div>
              <label htmlFor={`g-${slot}`} className={lbl}>
                Gender
              </label>
              <select id={`g-${slot}`} name="gender" defaultValue="FEMALE" className={`${fld} ${ring('gender')}`}>
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {GENDER_LABELS[g]}
                  </option>
                ))}
              </select>
              {err('gender')}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={`m-${slot}`} className={lbl}>
                Mobile
              </label>
              <input id={`m-${slot}`} name="contactNumber" {...PHONE_INPUT} maxLength={10} onChange={sanitizePhoneEvent} className={`${fld} ${ring('contactNumber')}`} />
              {err('contactNumber')}
            </div>
            <div>
              <label htmlFor={`e-${slot}`} className={lbl}>
                Email <span className="font-normal text-muted">(optional)</span>
              </label>
              <input id={`e-${slot}`} name="email" type="email" className={`${fld} ${ring('email')}`} />
              {err('email')}
            </div>
          </div>
          <div>
            <label htmlFor={`r-${slot}`} className={lbl}>
              Reason for visit
            </label>
            <select id={`r-${slot}`} name="visitReason" defaultValue="" className={`${fld} ${ring('visitReason')}`}>
              <option value="" disabled>
                Choose…
              </option>
              {VISIT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {VISIT_REASON_LABELS[r]}
                </option>
              ))}
            </select>
            {err('visitReason')}
          </div>
          <div>
            <label htmlFor={`n-${slot}`} className={lbl}>
              Note <span className="font-normal text-muted">(optional)</span>
            </label>
            <input id={`n-${slot}`} name="reason" maxLength={300} className={`${fld} ${ring('reason')}`} />
            {err('reason')}
          </div>

          <ErrorNote text={error} />
          <div className="mt-1 flex justify-end gap-2">
            <button type="button" onClick={close} disabled={busy} className={btnGhost}>
              Cancel
            </button>
            <button type="submit" disabled={busy} className={btnMain}>
              {busy ? 'Saving…' : 'Add appointment'}
            </button>
          </div>
        </form>
      </Popup>
    </>
  );
}
