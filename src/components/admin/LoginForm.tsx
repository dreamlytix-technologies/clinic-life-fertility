'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { DEMO_PASSWORD } from '@/core/admin/auth';
import { ROLE_LABELS } from '@/core/admin/roles';
import { SAMPLE_STAFF } from '@/core/store/sample';
import { currentAdmin, demoFetch } from '@/demo/api';

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  // Already signed in: go straight to the panel.
  useEffect(() => {
    void currentAdmin().then((who) => who && router.replace('/admin'));
  }, [router]);

  async function signIn(email: string, password: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await demoFetch('/api/admin/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      if (!res.ok) {
        const body = (await res.json()) as { error?: { message?: string } };
        setError(body.error?.message ?? 'Could not sign in. Please try again.');
        return;
      }
      router.replace('/admin');
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    void signIn(String(form.get('email') ?? ''), String(form.get('password') ?? ''));
  }

  const fieldIcon = 'pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted transition group-focus-within:text-plum';

  return (
    <form onSubmit={onSubmit} className="mt-6 grid gap-4" noValidate>
      <div>
        <label htmlFor="email" className="label !text-[0.84rem]">
          Email
        </label>
        <div className="group relative">
          <Icon name="mail" size={17} className={fieldIcon} />
          <input id="email" name="email" type="email" autoComplete="username" required placeholder="you@clinic.com" className="field !pl-10" />
        </div>
      </div>
      <div>
        <label htmlFor="password" className="label !text-[0.84rem]">
          Password
        </label>
        <div className="group relative">
          <Icon name="lock" size={17} className={fieldIcon} />
          <input
            id="password"
            name="password"
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            required
            placeholder="••••••••"
            className="field !pr-16 !pl-10"
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-pressed={show}
            aria-controls="password"
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md px-2 py-1 text-[0.76rem] font-semibold text-plum hover:bg-blush/50"
          >
            {show ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>
      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-lg bg-[#F6E3E5] px-3 py-2 text-[0.85rem] font-medium text-danger">
          <Icon name="alert" size={15} className="mt-0.5 shrink-0" /> {error}
        </p>
      )}
      <button type="submit" className="btn btn-plum group mt-1 w-full justify-center !min-h-12" disabled={busy}>
        {busy ? (
          'Signing in…'
        ) : (
          <>
            Sign in <Icon name="arrow" size={16} className="transition group-hover:translate-x-0.5" />
          </>
        )}
      </button>

      <div className="border-t border-line pt-4">
        <p className="text-[0.8rem] font-semibold text-ink-soft">Demo: sign in with one click as</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {SAMPLE_STAFF.map((s) => (
            <button key={s.email} type="button" disabled={busy} title={s.email} onClick={() => void signIn(s.email, DEMO_PASSWORD)} className="btn btn-quiet justify-center !min-h-10 !px-3 !text-[0.84rem]">
              {ROLE_LABELS[s.role]}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[0.76rem] text-muted">
          Or type {SAMPLE_STAFF[0]!.email} and the password <code className="font-semibold select-all">{DEMO_PASSWORD}</code>
        </p>
      </div>
    </form>
  );
}
