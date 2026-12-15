'use client';

import { ScheduleManager } from '@/components/admin/ScheduleManager';
import { notices as builtInNotices } from '@/data';
import { Card, CardTitle, PageHeader } from '@/components/admin/ui';
import { weeklyTable } from '@/core/booking/schedule';
import { zonedParts } from '@/core/booking/time';
import { formatMoney } from '@/core/domain';
import { LivePage, requireAdminPage, type Render } from '@/demo/live';
import { demoStore } from '@/demo/store';

const render: Render = async () => {
  await requireAdminPage('schedule.edit');
  const store = await demoStore();
  const settings = await store.getSettings();
  const today = zonedParts(new Date(), settings.clinic.timezone).date;
  const staff = await store.listStaffExceptions();
  const staffDates = new Set(staff.map((e) => e.date));
  const upcoming = settings.exceptions
    .filter((e) => e.date >= today)
    .map((e) => ({ ...e, editable: staffDates.has(e.date) }));
  const { rules } = settings;
  // Staff notices (removable) first, then the built-in website notices.
  const noticeList = [
    ...(await store.listStaffNotices()).map((n) => ({ ...n, editable: true })),
    ...builtInNotices.filter((n) => n.isActive).map((n) => ({ ...n, editable: false })),
  ];

  return (
    <div className="grid gap-4">
      <PageHeader
        kicker="Schedule"
        title="Clinic hours & closures"
        intro="Close a day, shorten a day, block single times or post a website notice. Existing bookings stay as they are."
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_20rem] lg:items-start">
        <ScheduleManager today={today} upcoming={upcoming} notices={noticeList} />

        <div className="grid gap-4">
          <Card>
            <CardTitle>Weekly hours</CardTitle>
            <ul className="divide-y divide-line text-[0.88rem]">
              {weeklyTable(settings.weekly).map((d) => (
                <li key={d.dayOfWeek} className="flex items-center justify-between gap-3 px-5 py-2.5">
                  <span className="font-semibold">{d.day}</span>
                  <span className={`text-right ${d.open ? '' : 'text-danger'}`}>{d.text}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <CardTitle>Fees & booking rules</CardTitle>
            <dl className="grid gap-2.5 px-5 py-4 text-[0.86rem]">
              <Rule label="Consultation fee" value={formatMoney(rules.consultationFee)} />
              {Object.entries(rules.consultationFeeByWeekday ?? {}).map(([dow, fee]) => (
                <Rule key={dow} label={`Fee on ${weeklyTable(settings.weekly).find((d) => d.dayOfWeek === Number(dow))?.day}`} value={formatMoney(fee ?? 0)} />
              ))}
              <Rule label="Registration fee (online)" value={formatMoney(rules.advancePayment)} />
              <Rule label="Time per patient" value={`${rules.slotDurationMinutes} min`} />
              <Rule label="Patients can book" value={`Today + ${rules.bookingWindowDays} days`} />
            </dl>          </Card>
        </div>
      </div>
    </div>
  );
};

export default function View() {
  return <LivePage render={render} />;
}

function Rule({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}
