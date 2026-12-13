/** Server-only helpers for the staff panel (never import from client files). */
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ADMIN_COOKIE, identify, type AdminIdentity } from '@/core/admin/auth';
import { can, type Permission } from '@/core/admin/roles';
import { api } from './api';

export async function currentAdmin(): Promise<AdminIdentity | null> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  return identify(await api.server.store(), token);
}

/** Use at the top of every panel page. Sends signed-out visitors to the login page. */
export async function requireAdminPage(perm?: Permission): Promise<AdminIdentity> {
  const who = await currentAdmin();
  if (!who) redirect('/admin/login');
  if (perm && !can(who.role, perm)) redirect('/admin?denied=1');
  return who;
}
