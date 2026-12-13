import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { AdminRole, AdminUser } from '../domain';
import { sha256 } from '../security';
import { normalizeRole } from './roles';
import type { ClinicStore } from '../store/types';

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, keylen: number) => Promise<Buffer>;

export const ADMIN_COOKIE = 'lfc_admin';
export const SESSION_HOURS = 12;
export const MIN_PASSWORD = 10;

/** What the panel and API see about the signed-in staff member (never the hash). */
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
  const bytes = randomBytes(12);
  const s = Array.from(bytes, (b) => chars[b % chars.length]).join('');
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 12)}`;
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString('base64url')}$${hash.toString('base64url')}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [algo, saltB64, hashB64] = stored.split('$');
  if (algo !== 'scrypt' || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, 'base64url');
  const got = await scrypt(password, Buffer.from(saltB64, 'base64url'), expected.length);
  return got.length === expected.length && timingSafeEqual(got, expected);
}

/**
 * First run: when there are no staff accounts yet, create the owner account
 * from ADMIN_EMAIL / ADMIN_PASSWORD (set them in Railway, log in once, then
 * you can remove ADMIN_PASSWORD).
 */
async function bootstrapOwner(store: ClinicStore) {
  if ((await store.countAdmins()) > 0) return;
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < MIN_PASSWORD) return;
  try {
    await store.createAdmin({ email, name: process.env.ADMIN_NAME?.trim() || 'Clinic admin', role: 'ADMIN', passwordHash: await hashPassword(password) });
  } catch {
    // Another request created it at the same moment.
  }
}

// A real hash to compare against when the email is unknown, so timing does not reveal which emails exist.
let dummyHash: Promise<string> | undefined;

/** Check credentials and open a session. Returns the raw session token (goes in an httpOnly cookie). */
export async function login(store: ClinicStore, email: string, password: string, now = new Date()) {
  await bootstrapOwner(store);
  const user = await store.findAdminByEmail(email.trim().toLowerCase());
  dummyHash ??= hashPassword(randomBytes(12).toString('hex'));
  const ok = await verifyPassword(password, user?.passwordHash ?? (await dummyHash));
  if (!user || !ok || !user.active) return null;

  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(now.getTime() + SESSION_HOURS * 3600_000);
  await store.createSession({ tokenHash: sha256(token), userId: user.id, expiresAt: expiresAt.toISOString(), createdAt: now.toISOString() });
  await store.updateAdmin(user.id, { lastLoginAt: now.toISOString() });
  return { token, expiresAt, user: identityOf(user) };
}

export async function logout(store: ClinicStore, token: string | undefined) {
  if (token) await store.deleteSession(sha256(token));
}

/** Resolve a session token to an active staff member, or null. */
export async function identify(store: ClinicStore, token: string | undefined, now = new Date()): Promise<AdminIdentity | null> {
  if (!token || token.length > 100) return null;
  const session = await store.findSession(sha256(token), now);
  if (!session) return null;
  const user = await store.findAdminById(session.userId);
  return user?.active ? identityOf(user) : null;
}

/** Read one cookie from a raw Cookie header. */
export function readCookie(header: string | null, name: string) {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return undefined;
}

export function sessionCookie(token: string, expires: Date) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${ADMIN_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Expires=${expires.toUTCString()}${secure}`;
}

export const clearedCookie = () => `${ADMIN_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
