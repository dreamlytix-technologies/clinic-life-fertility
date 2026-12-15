/**
 * The demo's "database": sample bookings kept in this browser's localStorage.
 * Nothing is sent anywhere, and every visitor has their own copy. Browser only.
 *
 * The sample dates are relative to today, so the data is made again on the first visit of each day.
 */
import { zonedParts } from '@/core/booking/time';
import { seed } from '@/core/content/seed';
import { MemoryStore } from '@/core/store/memory';
import { createSampleStore } from '@/core/store/sample';

const DATA_KEY = 'lfc.demo.data';
const SESSION_KEY = 'lfc.demo.session';

let current: Promise<MemoryStore> | null = null;
let version = 0;
const listeners = new Set<() => void>();

const today = () => zonedParts(new Date(), seed.settings.clinic.timezone).date;

// localStorage can be blocked (private mode): the demo then lasts until the page is reloaded.
const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* storage blocked or full */
  }
};

async function open(): Promise<MemoryStore> {
  try {
    const saved = JSON.parse(read(DATA_KEY) ?? 'null') as { day: string; data: ReturnType<MemoryStore['dump']> } | null;
    if (saved?.day === today()) return new MemoryStore(seed).restore(saved.data);
  } catch {
    /* unreadable data: start again */
  }
  const store = await createSampleStore(seed);
  save(store);
  return store;
}

const save = (store: MemoryStore) => write(DATA_KEY, JSON.stringify({ day: today(), data: store.dump() }));

export const demoStore = () => (current ??= open());
/** Call after every change. */
export const saveDemo = async () => save(await demoStore());

/** Redraw the pages on screen from the saved data. */
export function refreshDemo() {
  version += 1;
  listeners.forEach((fn) => fn());
}
export const demoVersion = () => version;

export function subscribeDemo(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

/** Throw away every change and start again with fresh sample data (also signs out). */
export function resetDemo() {
  write(DATA_KEY, null);
  write(SESSION_KEY, null);
  current = null;
}

export const sessionToken = () => read(SESSION_KEY) ?? undefined;
export const setSessionToken = (token: string | null) => write(SESSION_KEY, token);

// Another tab changed something: use its data, so the tabs never overwrite each other.
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key !== DATA_KEY && e.key !== SESSION_KEY && e.key !== null) return;
    current = null;
    refreshDemo();
  });
