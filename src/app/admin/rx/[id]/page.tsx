import { notFound } from 'next/navigation';
import { PrintTools } from '@/components/admin/PrintTools';
import { LogoMark } from '@/components/ui/Icon';
import { CLINIC, DOCTOR } from '@/data';
import { formatDateLong, formatTime12, zonedParts } from '@/core/booking/time';
import { ROLE_LABELS } from '@/core/admin/roles';
import { GENDER_LABELS } from '@/core/domain';
import { api } from '@/lib/api';
import { requireAdminPage } from '@/lib/admin';
import { canSeeBooking } from '@/core/admin/roles';

export const metadata = { title: 'Prescription' };

/** Printable prescription on the clinic letterhead (A4). */
export default async function RxPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const who = await requireAdminPage('rx.print');
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const store = await api.server.store();
  const a = await store.findById(id);
  const today = zonedParts(new Date(), (await store.getSettings()).clinic.timezone).date;
  // Doctor: Confirmed / Completed only, nothing on a future date.
  if (!a || !canSeeBooking(who.role, a, today)) notFound();
  const rx = a.prescription;
  const p = a.patient;
  const vitals = [rx?.vitals?.weight && `Wt: ${rx.vitals.weight}`, rx?.vitals?.bp && `BP: ${rx.vitals.bp}`, rx?.vitals?.lmp && `LMP: ${rx.vitals.lmp}`].filter(Boolean);

  return (
    <div className="min-h-dvh bg-[#EDE6E3] pb-10 print:bg-white print:pb-0">
      <PrintTools auto={sp.print === '1' && !!rx} backHref={`/admin/appointments/${a.id}`} />

      <article className="mx-auto flex min-h-[277mm] w-full max-w-[210mm] flex-col bg-white px-[14mm] py-[12mm] text-[10.5pt] leading-snug text-ink shadow-[0_10px_40px_-20px_rgb(46_21_48/0.5)] print:min-h-[265mm] print:max-w-none print:p-0 print:shadow-none">
        {/* Letterhead */}
        <header className="flex items-start justify-between gap-6 border-b-[2.5px] border-plum-deep pb-3">
          <div className="flex items-center gap-3">
            <LogoMark size={46} />
            <div className="leading-tight">
              <p className="font-display text-[17pt] font-bold text-plum-deep">{CLINIC.name}</p>
              <p className="mt-0.5 text-[8.5pt] text-ink-soft">
                {CLINIC.line1}, {CLINIC.line2}, {CLINIC.city} {CLINIC.postalCode}
              </p>
              <p className="text-[8.5pt] text-ink-soft">
                {CLINIC.phoneDisplay} · {CLINIC.hoursLabel}
              </p>
            </div>
          </div>
          <div className="text-right leading-tight">
            <p className="font-display text-[13pt] font-bold text-plum-deep">
              {DOCTOR.honorific} {DOCTOR.name}
            </p>
            <p className="mt-0.5 max-w-[70mm] text-[7.8pt] text-ink-soft">{DOCTOR.qualificationsLine}</p>
            <p className="text-[7.8pt] font-semibold text-gold-ink">Gynaecologist &amp; Fertility Specialist</p>
          </div>
        </header>

        {/* Patient */}
        <section className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1 border-b border-line py-2.5 text-[9.5pt]">
          <p>
            <span className="text-muted">Patient: </span>
            <strong>{p.patientName}</strong>
            <span className="text-ink-soft">
              {' '}
              · {p.age} yrs{p.gender ? ` · ${GENDER_LABELS[p.gender]}` : ''}
            </span>
          </p>
          <p className="text-right">
            <span className="text-muted">Date: </span>
            <strong>{formatDateLong(a.date)}</strong>
          </p>
          <p className="text-ink-soft">
            <span className="text-muted">Mobile: </span>
            {p.contactNumber}
            {vitals.length > 0 && <span> · {vitals.join(' · ')}</span>}
          </p>
          <p className="text-right font-mono text-[8.5pt] text-ink-soft">
            {a.reference} · {formatTime12(a.startTime)}
          </p>
        </section>

        {!rx ? (
          <p className="py-16 text-center text-muted">No prescription has been written for this visit yet.</p>
        ) : (
          <div className="grid flex-1 grid-cols-[34%_1fr]">
            {/* Left: complaints, diagnosis, tests */}
            <aside className="grid content-start gap-4 border-r border-line py-4 pr-4 text-[9.5pt]">
              {rx.complaints && <Block title="Complaints">{rx.complaints}</Block>}
              {rx.diagnosis && <Block title="Diagnosis">{rx.diagnosis}</Block>}
              {rx.tests && <Block title="Investigations advised">{rx.tests}</Block>}
            </aside>

            {/* Right: medicines, advice, follow-up */}
            <section className="grid content-start gap-4 py-4 pl-5">
              <p className="font-display text-[22pt] leading-none font-bold text-plum-deep italic">℞</p>
              {rx.medicines.length > 0 ? (
                <ol className="grid gap-2.5">
                  {rx.medicines.map((m, i) => (
                    <li key={i} className="grid grid-cols-[1.4rem_1fr] gap-x-1">
                      <span className="font-bold text-plum-deep">{i + 1}.</span>
                      <span>
                        <span className="block font-bold">{m.name}</span>
                        <span className="block text-[9.5pt] text-ink-soft">
                          {[m.dose, m.when, m.duration && `for ${m.duration}`].filter(Boolean).join('  ·  ')}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-ink-soft">No medicines.</p>
              )}
              {rx.advice && <Block title="Advice">{rx.advice}</Block>}
              {rx.followUp && (
                <p className="rounded-md bg-[#F7EDEB] px-3 py-2 text-[9.5pt] [print-color-adjust:exact]">
                  <strong className="text-plum-deep">Follow-up:</strong> {formatDateLong(rx.followUp)}. Please book online or call {CLINIC.phoneDisplay}.
                </p>
              )}
            </section>
          </div>
        )}

        {rx?.recordedBy && rx.recordedBy.role !== 'DOCTOR' && rx.recordedBy.role !== 'ADMIN' && (
          <p className="mt-4 text-[8.5pt] text-ink-soft">
            Vitals recorded by {rx.recordedBy.name} ({ROLE_LABELS[rx.recordedBy.role]}).
          </p>
        )}

        {/* Signature + footer */}
        <footer className="mt-auto pt-10">
          <div className="flex items-end justify-between gap-6">
            <p className="max-w-[95mm] text-[7.5pt] text-muted">
              Take medicines only as written. In an emergency, go to the nearest hospital.
            </p>
            <div className="w-[60mm] text-center">
              <div className="border-t border-ink/60 pt-1 text-[9pt] font-semibold">
                {rx?.signedBy?.role === 'DOCTOR' ? rx.signedBy.name : `${DOCTOR.honorific} ${DOCTOR.name}`}
              </div>
              <p className="text-[7.5pt] text-muted">Signature</p>
            </div>
          </div>
        </footer>
      </article>
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[7.8pt] font-bold tracking-[0.14em] text-gold-ink uppercase">{title}</p>
      <p className="mt-1 whitespace-pre-line">{children}</p>
    </div>
  );
}
