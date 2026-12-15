import type { AdminRole, AdminUser } from '../domain';
import { randomBytes, toHex } from '../ids';
import { normalizeRole } from './roles';
import type { ClinicStore } from '../store/types';

export const SESSION_HOURS = 12;
export const MIN_PASSWORD = 10;

/** Every sample account starts with this password. It is shown on the sign-in page: it protects nothing. */
export const DEMO_PASSWORD = 'lfc-demo-2026';
/** Stored in place of a hash while an account still uses DEMO_PASSWORD. */
export const DEMO_PASSWORD_MARK = 'demo';

/** What the panel sees about the signed-in staff member (never the hash). */
export interface AdminIdentity {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
}

export const identityOf = (u: AdminUser): AdminIdentity => ({ id: u.id, email: u.email, name: u.name, role: normalizeRole(u.role) });

/** Random, easy-to-type password like "k7Rm-x4Pq-9wTe" (no 0/O, 1/l/I). */
export function generatePassword() {
  const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const s = Array.from(randomBytes(12), (b) => chars[b % chars.length]).join('');
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 12)}`;
}

async function derive(password: string, salt: Uint8Array<ArrayBuffer>) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  return toHex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100_000 }, key, 256)));
}

/** A password typed into the demo is never kept as plain text, not even in the visitor's own browser. */
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `pbkdf2$${toHex(salt)}$${await derive(password, salt)}`;
}

export async function verifyPassword(password: string, stored: string) {
  if (stored === DEMO_PASSWORD_MARK) return password === DEMO_PASSWORD;
  const [algo, salt, hash] = stored.split('$');
  if (algo !== 'pbkdf2' || !salt || !hash) return false;
  return (await derive(password, Uint8Array.from(salt.match(/../g)!, (h) => parseInt(h, 16)))) === hash;
}

/** Check credentials and open a session. */
export async function login(store: ClinicStore, email: string, password: string, now = new Date()) {
  const user = await store.findAdminByEmail(email.trim().toLowerCase());
  if (!user || !user.active || !(await verifyPassword(password, user.passwordHash))) return null;

  const token = toHex(randomBytes(24));
  const expiresAt = new Date(now.getTime() + SESSION_HOURS * 3600_000);
  await store.createSession({ token, userId: user.id, expiresAt: expiresAt.toISOString(), createdAt: now.toISOString() });
  await store.updateAdmin(user.id, { lastLoginAt: now.toISOString() });
  return { token, expiresAt, user: identityOf(user) };
}

export async function logout(store: ClinicStore, token: string | undefined) {
  if (token) await store.deleteSession(token);
}

/** Resolve a session token to an active staff member, or null. */
export async function identify(store: ClinicStore, token: string | undefined, now = new Date()): Promise<AdminIdentity | null> {
  if (!token) return null;
  const session = await store.findSession(token, now);
  if (!session) return null;
  const user = await store.findAdminById(session.userId);
  return user?.active ? identityOf(user) : null;
}
