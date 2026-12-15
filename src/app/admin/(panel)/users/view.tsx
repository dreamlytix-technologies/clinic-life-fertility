'use client';

import { UsersManager } from '@/components/admin/UsersManager';
import { Card } from '@/components/admin/ui';
import { can, normalizeRole, ROLE_LABELS, ROLE_SUMMARY, type Permission } from '@/core/admin/roles';
import { ADMIN_ROLES } from '@/core/domain';
import { LivePage, requireAdminPage, type Render } from '@/demo/live';
import { demoStore } from '@/demo/store';

const COLUMNS: { p: Permission; label: string }[] = [
  { p: 'bookings.view', label: 'See bookings' },
  { p: 'bookings.edit', label: 'Edit / move' },
  { p: 'slip.print', label: 'Print slip' },
  { p: 'rx.print', label: 'Print Rx' },
  { p: 'rx.view', label: 'Read Rx' },
  { p: 'rx.vitals', label: 'Vitals' },
  { p: 'rx.write', label: 'Write Rx' },
  { p: 'payments.view', label: 'Payments' },
  { p: 'schedule.edit', label: 'Schedule' },
  { p: 'staff.manage', label: 'Staff' },
];

const render: Render = async () => {
  const who = await requireAdminPage('staff.manage');
  const users = (await (await demoStore()).listAdmins()).map(({ passwordHash: _p, ...u }) => ({ ...u, role: normalizeRole(u.role) }));
  return (
    <div className="grid gap-4">
      <div>
        <p className="text-[0.72rem] font-bold tracking-[0.18em] text-gold-ink uppercase">Admin</p>
        <h1 className="mt-1 text-[1.6rem] leading-tight font-bold tracking-[-0.02em] text-plum-deep">Staff accounts</h1>
        <p className="mt-1 text-[0.9rem] text-muted">Give each person their own account. What they can open depends on their role.</p>
      </div>
      <UsersManager users={users} meId={who.id} />
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] text-[0.84rem]">
            <thead className="text-[0.7rem] font-bold tracking-wide text-muted uppercase">
              <tr className="border-b border-line">
                <th className="px-5 py-2.5 text-left">Role</th>
                {COLUMNS.map((c) => (
                  <th key={c.p} className="px-2 py-2.5 text-center">{c.label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {ADMIN_ROLES.map((r) => (
                <tr key={r}>
                  <td className="px-5 py-2.5">
                    <span className="font-semibold">{ROLE_LABELS[r]}</span>
                    <span className="block text-[0.74rem] text-muted">{ROLE_SUMMARY[r]}</span>
                  </td>
                  {COLUMNS.map((c) => (
                    <td key={c.p} className="px-2 py-2.5 text-center">
                      {can(r, c.p) ? <span className="font-bold text-ok" aria-label="Yes">✓</span> : <span className="text-line" aria-label="No">—</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default function View() {
  return <LivePage render={render} />;
}
