import { AdminShell } from '@/components/admin/AdminNav';
import { requireAdminPage } from '@/lib/admin';
import { isDemo } from '@/lib/server';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const who = await requireAdminPage();
  const demo = await isDemo();
  return (
    <AdminShell user={{ name: who.name, email: who.email, role: who.role }} demo={demo}>
      {children}
    </AdminShell>
  );
}
