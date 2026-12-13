import { notFound } from 'next/navigation';
import { AppointmentEditor } from '@/components/admin/AppointmentEditor';
import { toAdminView } from '@/core/admin/service';
import { previousVisits } from '@/core/admin/visits';
import { zonedParts } from '@/core/booking/time';
import { can, canEditClinical, canPrintSlip, canSeeBooking, FUTURE_MESSAGE, isFutureBooking, isLockedFor, LOCKED_MESSAGE } from '@/core/admin/roles';
import { api } from '@/lib/api';
import { requireAdminPage } from '@/lib/admin';

export const metadata = { title: 'Booking' };

export default async function AppointmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const who = await requireAdminPage('bookings.view');
  const { id } = await params;
  const store = await api.server.store();
  const a = await store.findById(id);
  if (!a) notFound();
  const rxView = can(who.role, 'rx.view');
  const [settings, history] = await Promise.all([store.getSettings(), previousVisits(store, a)]);
  const today = zonedParts(new Date(), settings.clinic.timezone).date;
  // A future date is read-only for everyone (Admin too) until the day of the visit.
  const future = isFutureBooking(a, today);
  // Print slip: only after payment, never on a future date, and never once the visit is prescribed / completed.
  const canPrint = canPrintSlip(who.role, a, today);
  // Completed visits are read-only for everyone except Admin; vitals / Rx only while Confirmed.
  const locked = isLockedFor(who.role, a.status) || future;
  const clinical = canEditClinical(who.role, a.status) && !future;
  // Without Rx access, show only when they came (no clinical details).
  const visits = rxView ? history : history.map(({ prescription: _rx, ...v }) => v);
  // Doctor / Jr. Doctor: Confirmed and Completed only, and nothing on a future date.
  if (!canSeeBooking(who.role, a, today)) notFound();

  return (
    <>
      <div className="no-print">
        <AppointmentEditor
          key={a.updatedAt}
          appointment={toAdminView(a)}
          today={today}
          previous={visits}
          perms={{ edit: !locked && can(who.role, 'bookings.edit'), print: canPrint, rxView, rxVitals: clinical && can(who.role, 'rx.vitals'), rxWrite: clinical && can(who.role, 'rx.write'), rxPrint: can(who.role, 'rx.print') }}
          lockedNote={future ? FUTURE_MESSAGE : locked ? LOCKED_MESSAGE : undefined}
        />
      </div>
    </>
  );
}
