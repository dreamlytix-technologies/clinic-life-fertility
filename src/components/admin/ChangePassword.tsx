'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { demoFetch } from '@/demo/api';

const MIN = 10;

/**
 * Lock icon (sidebar, after your name) that opens a popup with three fields:
 * current password, new password, and the new one again. The
 * current password is checked; on success every session is signed out, so we go to the login page.
 */
export function ChangePassword() {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [show, setShow] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  function close() {
    if (busy) return;
    setOpen(false);
    setError(null);
    setFields({});
    setShow(false);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const currentPassword = String(f.get('currentPassword') ?? '');
    const password = String(f.get('password') ?? '');
    const confirm = String(f.get('confirm') ?? '');
    const bad: Record<string, string> = {};
    if (!currentPassword) bad.currentPassword = 'Enter your current password';
    if (password.length < MIN) bad.password = `At least ${MIN} characters`;
    else if (password === currentPassword) bad.password = 'Must be different from the current one';
    if (!bad.password && confirm !== password) bad.confirm = 'The two passwords do not match';
    setFields(bad);
    setError(null);
    if (Object.keys(bad).length) return;

    setBusy(true);
    const res = await demoFetch('/api/admin/me/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, password }),
    }).catch(() => null);
    if (res?.ok) {
      // Every session is signed out, including this one.
      window.location.href = '/admin/login';
      return;
    }
    setBusy(false);
    const data = (await res?.json().catch(() => ({}))) as { error?: { message?: string; fields?: Record<string, string> } } | undefined;
    if (data?.error?.fields) setFields(data.error.fields);
    setError(data?.error?.message ?? 'Could not change the password. Please try again.');
  }

  const type = show ? 'text' : 'password';
  const fld = 'field !min-h-10 !py-1.5 !text-[0.9rem]';
  const lbl = 'label !mb-1 !text-[0.8rem]';
  const err = (k: string) => fields[k] && <p className="mt-1 text-[0.76rem] font-medium text-danger">{fields[k]}</p>;
  const ring = (k: string) => (fields[k] ? '!border-danger' : '');

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Profile: change your password"
        className="flex w-full items-center justify-center gap-1.5 rounded-lg px-1.5 py-1.5 text-[0.78rem] font-semibold whitespace-nowrap text-cream/85 transition hover:bg-cream/12 hover:text-cream"
      >
        <Icon name="user" size={15} strokeWidth={1.9} />
        Profile
      </button>

      <dialog
        ref={ref}
        onClose={close}
        onCancel={(e) => busy && e.preventDefault()}
        onClick={(e) => e.target === ref.current && close()}
        aria-labelledby="pw-title"
        className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl bg-paper p-0 text-ink shadow-[0_30px_80px_-30px_rgb(46_21_48/0.6)] ring-1 ring-line backdrop:bg-plum-deep/45 backdrop:backdrop-blur-[2px]"
      >
        {open && (
          <form onSubmit={submit} noValidate className="grid gap-3.5 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="pw-title" className="text-[1.05rem] font-bold text-plum-deep">
                  Change password
                </h2>
                <p className="mt-0.5 text-[0.8rem] text-muted">You will be signed out and asked to sign in again.</p>
              </div>
              <button type="button" onClick={close} aria-label="Close" className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-blush-light hover:text-plum">
                <Icon name="close" size={15} />
              </button>
            </div>

            <div>
              <label htmlFor="pw-current" className={lbl}>
                Current password
              </label>
              <input id="pw-current" name="currentPassword" type={type} autoComplete="current-password" autoFocus className={`${fld} ${ring('currentPassword')}`} />
              {err('currentPassword')}
            </div>
            <div>
              <label htmlFor="pw-new" className={lbl}>
                New password
              </label>
              <input id="pw-new" name="password" type={type} autoComplete="new-password" className={`${fld} ${ring('password')}`} />
              {err('password') || <p className="mt-1 text-[0.74rem] text-muted">At least {MIN} characters.</p>}
            </div>
            <div>
              <label htmlFor="pw-confirm" className={lbl}>
                Confirm new password
              </label>
              <input id="pw-confirm" name="confirm" type={type} autoComplete="new-password" className={`${fld} ${ring('confirm')}`} />
              {err('confirm')}
            </div>

            <label className="flex items-center gap-2 text-[0.8rem] text-ink-soft">
              <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="size-4 accent-plum" /> Show passwords
            </label>

            {error && (
              <p role="alert" className="flex items-start gap-2 rounded-lg bg-[#F6E3E5] px-3 py-2 text-[0.82rem] font-medium text-danger">
                <Icon name="alert" size={14} className="mt-0.5 shrink-0" /> {error}
              </p>
            )}

            <div className="mt-1 flex justify-end gap-2">
              <button type="button" onClick={close} disabled={busy} className="rounded-lg px-4 py-2 text-[0.84rem] font-semibold text-ink-soft ring-1 ring-line transition hover:bg-blush-light">
                Cancel
              </button>
              <button type="submit" disabled={busy} className="rounded-lg bg-plum px-4 py-2 text-[0.84rem] font-semibold text-cream transition hover:bg-plum-deep disabled:opacity-60">
                {busy ? 'Saving…' : 'Change password'}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
