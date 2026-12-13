import type { ClinicSeed } from '../domain';
import { MemoryStore } from './memory';
import type { ClinicStore } from './types';

export type { ClinicStore } from './types';

const g = globalThis as unknown as { __lfcStore?: Promise<ClinicStore> };

/**
 * One store per server process.
 * - MONGODB_URI set → MongoStore (MongoDB Atlas): the real database.
 * - otherwise        → an empty MemoryStore with the site's settings only (nothing is kept on restart).
 *   Sign in with ADMIN_EMAIL / ADMIN_PASSWORD; there are no made-up bookings or demo logins.
 */
export function getStore(seed: ClinicSeed): Promise<ClinicStore> {
  g.__lfcStore ??= (async (): Promise<ClinicStore> => {
    if (process.env.MONGODB_URI) {
      const { MongoStore } = await import('./mongo');
      return new MongoStore(seed, process.env.MONGODB_URI);
    }
    return new MemoryStore(seed);
  })();
  return g.__lfcStore;
}

export const isDemoMode = () => !process.env.MONGODB_URI;
