'use client';
/**
 * Pages that show demo data. The site is exported as plain files, so these pages are drawn in the
 * browser: `render` reads the demo store and returns the page. It runs again when the address
 * (?date=…) changes and after `refreshDemo()`.
 */
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { AdminIdentity } from '@/core/admin/auth';
import { can, type Permission } from '@/core/admin/roles';
import { currentAdmin } from './api';
import { demoVersion, subscribeDemo } from './store';

class Redirect extends Error {
  constructor(public readonly to: string) {
    super(to);
  }
}
class NotFound extends Error {}

/** Call inside `render`: shows "not found" instead of the page. */
export function notFound(): never {
  throw new NotFound();
}

/** Call at the top of every panel page's `render`. Sends signed-out visitors to the sign-in page. */
export async function requireAdminPage(perm?: Permission): Promise<AdminIdentity> {
  const who = await currentAdmin();
  if (!who) throw new Redirect('/admin/login');
  if (perm && !can(who.role, perm)) throw new Redirect('/admin?denied=1');
  return who;
}

/** The address's ?name=value pairs. */
export type Query = Record<string, string | undefined>;
export type Render = (query: Query) => Promise<ReactNode>;

export const useDemoVersion = () => useSyncExternalStore(subscribeDemo, demoVersion, () => 0);

const Loading = () => (
  <div role="status" aria-label="Loading" className="grid gap-4">
    <div className="skeleton h-20 rounded-2xl" />
    <div className="skeleton h-72 rounded-2xl" />
  </div>
);

const Missing = () => (
  <div data-live-missing className="grid min-h-[50vh] place-items-center px-6 text-center">
    <div>
      <h1 className="text-[1.5rem] font-bold text-plum-deep">Not available</h1>
      <p className="mt-2 text-[0.92rem] text-muted">This booking was not found, or your role cannot open it. The sample data starts again every day.</p>
      <a href="/admin" className="btn btn-plum mt-6">
        Back to the dashboard
      </a>
    </div>
  </div>
);

function Live({ render }: { render: Render }) {
  const search = useSearchParams().toString();
  const router = useRouter();
  const version = useDemoVersion();
  const [page, setPage] = useState<ReactNode>(null);

  useEffect(() => {
    let stale = false;
    render(Object.fromEntries(new URLSearchParams(search))).then(
      (node) => !stale && setPage(node),
      (err) => {
        if (stale) return;
        if (err instanceof Redirect) return router.replace(err.to);
        if (!(err instanceof NotFound)) console.error('[demo]', err);
        setPage(<Missing />);
      },
    );
    return () => {
      stale = true;
    };
  }, [render, search, version, router]);

  // The page is drawn after the browser looked for #vitals / #prescription, so scroll there now.
  const ready = page !== null;
  useEffect(() => {
    if (ready && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [ready]);

  return page ?? <Loading />;
}

export function LivePage({ render }: { render: Render }) {
  return (
    <Suspense fallback={<Loading />}>
      <Live render={render} />
    </Suspense>
  );
}
