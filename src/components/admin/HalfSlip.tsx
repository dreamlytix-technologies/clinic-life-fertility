import { formatTime12 } from '@/core/booking/time';
import { balanceDue, formatMoney, GENDER_LABELS, slipAmount, type AppointmentRecord, type PublicBooking } from '@/core/domain';
import { LogoMark } from '@/components/ui/Icon';
import { SLIP_NOTES } from '@/data';

/** Pieces of "2026-11-19" for the date box. */
function dateParts(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  const opt = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('en-IN', { ...o, timeZone: 'UTC' });
  return { day: String(d.getUTCDate()).padStart(2, '0'), monthYear: `${opt({ month: 'short' })} ${d.getUTCFullYear()}`, weekday: opt({ weekday: 'long' }) };
}

function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? 'col-span-2' : undefined}>
      <dt className="text-[6.8pt] tracking-[0.12em] text-[#555] uppercase">{label}</dt>
      <dd className="mt-0.5 text-[9.5pt] font-semibold text-black">{children}</dd>
    </div>
  );
}

/**
 * The patient slip for the front desk: BLACK AND WHITE only, sized to HALF an A4 sheet
 * (210 × 148.5 mm) so two patients' slips fit on one A4 page.
 */
export function HalfSlip({ a, b, printedAt }: { a: AppointmentRecord; b: PublicBooking; printedAt: string }) {
  const { day, monthYear, weekday } = dateParts(a.date);
  const paidUp = a.status === 'CONFIRMED' && balanceDue(a) <= 0;
  const visit = [b.visitReasonLabel ?? 'Consultation', b.serviceTitle].filter(Boolean).join(' · ');
  const box = 'rounded-md border border-black';

  return (
    <section
      data-slip
      className="half-slip box-border flex h-[148.5mm] w-[210mm] flex-col bg-white px-[9mm] py-[7mm] text-[8.5pt] leading-snug text-black grayscale"
    >
      <div className={`flex min-h-0 flex-1 flex-col px-[5mm] py-[3.5mm] ${box}`}>
        {/* Letterhead */}
        <div className="flex items-center justify-between gap-4 border-b-2 border-black pb-[2.5mm]">
          <div className="flex items-center gap-2.5">
            <LogoMark size={30} />
            <span className="flex flex-col leading-none">
              <span className="font-display text-[13pt] font-bold">Life Fertility Centre</span>
              <span className="mt-1 text-[6.6pt] font-semibold tracking-[0.2em] uppercase">{b.doctorName}</span>
            </span>
          </div>
          <div className="text-right">
            <p className="text-[6.6pt] tracking-[0.18em] uppercase">Booking ID</p>
            <p className="mt-0.5 border border-black px-2 py-0.5 font-mono text-[10pt] font-bold tracking-wider">{a.reference}</p>
          </div>
        </div>

        {/* Title (no status on the slip) */}
        <h1 className="pt-[2.5mm] font-display text-[12.5pt] font-bold">Appointment Slip</h1>

        {/* Date / time / visit */}
        <div className="mt-[2.5mm] grid grid-cols-[auto_1fr] gap-[3mm]">
          <div className={`flex flex-col items-center justify-center px-[4mm] py-[1.5mm] ${box}`}>
            <span className="font-display text-[18pt] leading-none font-bold">{day}</span>
            <span className="mt-0.5 text-[6.6pt] font-semibold tracking-[0.12em] uppercase">{monthYear}</span>
          </div>
          <dl className={`grid grid-cols-3 gap-x-4 px-[4mm] py-[2mm] ${box}`}>
            <Field label="Day">{weekday}</Field>
            <Field label="Time">
              <span className="whitespace-nowrap">
                {formatTime12(a.startTime)} – {formatTime12(a.endTime)}
              </span>
            </Field>
            <Field label="Visit">{visit}</Field>
          </dl>
        </div>

        {/* Patient + payment */}
        <div className="mt-[2.5mm] grid grid-cols-[1.7fr_1fr] gap-[3mm]">
          <dl className={`grid grid-cols-3 gap-x-4 gap-y-1.5 px-[4mm] py-[2mm] ${box}`}>
            <div className="col-span-3">
              <Field label="Patient name">{a.patient.patientName}</Field>
            </div>
            <Field label="Age">{a.patient.age} yrs</Field>
            <Field label="Gender">{a.patient.gender ? GENDER_LABELS[a.patient.gender] : '—'}</Field>
            <Field label="Mobile">{a.patient.contactNumber}</Field>
          </dl>
          <div className={`flex flex-col justify-center px-[4mm] py-[2mm] ${box}`}>
            <p className="text-[6.8pt] tracking-[0.12em] text-[#555] uppercase">Payment</p>
            <p className="font-display text-[20pt] leading-tight font-bold">{formatMoney(slipAmount(a.consultationFee), a.currency)}</p>
            {paidUp && <p className="text-[8pt] font-semibold">Paid in full</p>}
          </div>
        </div>

        {/* Clinic + notes */}
        <div className="mt-[2.5mm] grid min-h-0 flex-1 grid-cols-[1fr_1.3fr] gap-[3mm] text-[7.4pt]">
          <div className={`px-[4mm] py-[2mm] ${box}`}>
            <p className="mb-1 text-[6.8pt] tracking-[0.12em] text-[#555] uppercase">Clinic</p>
            <p>
              <span className="font-semibold">{b.clinic.name}</span>, {b.clinic.address.replace('West Bengal', 'WB')}
            </p>
            <p className="mt-1 font-semibold">Phone: {b.clinic.phoneDisplay}</p>
          </div>
          <div className={`px-[4mm] py-[2mm] ${box}`}>
            <p className="mb-1 text-[6.8pt] tracking-[0.12em] text-[#555] uppercase">Please note</p>
            <ol className="grid gap-0.5">
              {SLIP_NOTES.map((n, i) => (
                <li key={n.text}>
                  {i + 1}. {n.text}
                  {n.strong && <span className="font-semibold"> {n.strong}</span>}
                </li>
              ))}
            </ol>
          </div>
        </div>

        <p className="mt-[2mm] border-t border-black pt-[1.5mm] text-center text-[6.4pt]">
          Computer-generated slip, no signature needed · Printed {printedAt}
        </p>
      </div>
    </section>
  );
}
