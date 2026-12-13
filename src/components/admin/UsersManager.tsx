'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ROLE_LABELS } from '@/core/admin/roles';
import { ADMIN_ROLES, type AdminRole, type AdminUser } from '@/core/domain';
import { Icon } from '@/components/ui/Icon';
import { ConfirmDialog, type ConfirmRequest } from './ConfirmDialog';
import { Card, CardTitle } from './ui';
import { PHONE_INPUT, sanitizePhoneEvent } from '@/lib/phone';

type SafeUser = Omit<AdminUser, 'passwordHash'>;

interface SendResult {
  ok: boolean;
  message?: string;
  /** Set by create / reset password. */
  emailed?: boolean;
  password?: string;
}

async function send(url: string, method: string, body?: unknown): Promise<SendResult> {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as { error?: { message?: string }; emailed?: boolean; password?: string };
  return { ok: res.ok, message: data.error?.message, emailed: data.emailed, password: data.password };
}

const ROLE_TONE: Record<AdminRole, string> = {
  ADMIN: 'bg-plum-deep text-cream',
  DOCTOR: 'bg-plum/12 text-plum-deep',
  JUNIOR_DOCTOR: 'bg-[#E6EEF8] text-[#2D4F7C]',
  STAFF: 'bg-blush-light text-ink-soft',
};

const initials = (name: string) =>
  name
    .replace(/^dr\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

const fmt = (iso?: string) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : 'Never';

export function UsersManager({ users, meId }: { users: SafeUser[]; meId: string }) {
  const router = useRouter();
  const [flash, setFlash] = useState<{ ok: boolean; text: string; password?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [role, setRole] = useState<AdminRole>('STAFF');
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);

  async function act(promise: Promise<SendResult>, success: (r: SendResult) => string) {
    setBusy(true);
    const r = await promise;
    setBusy(false);
    setFlash(
      r.ok
        ? { ok: true, text: success(r), password: r.emailed === false ? r.password : undefined }
        : { ok: false, text: r.message ?? 'Something went wrong.' },
    );
    if (r.ok) router.refresh();
    return r.ok;
  }

  /** After a password was made: say it was emailed, or show it once when email isn't set up. */
  const passwordNote = (r: SendResult, who: string, lead: string) =>
    r.emailed ? `${lead} The password was emailed to ${who}.` : `${lead} Email isn't set up yet, so share this password with them privately:`;

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const f = new FormData(formEl);
    const email = String(f.get('email') ?? '');
    const ok = await act(
      send('/api/admin/users', 'POST', { name: f.get('name'), mobile: f.get('mobile'), email, role: f.get('role') }),
      (r) => passwordNote(r, email, 'Account created.'),
    );
    if (ok) {
      formEl.reset();
      setRole('STAFF');
    }
  }

  return (
    // Side by side (xl+), both cards stretch to the taller one's height.
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-stretch">
      <Card className="@container overflow-hidden">
        <CardTitle>Accounts</CardTitle>
        {flash && (
          <div role="status" className={`mx-5 mt-4 rounded-lg px-3 py-2 text-[0.86rem] font-medium ${flash.ok ? 'bg-[#E4F1E8] text-ok' : 'bg-[#F6E3E5] text-danger'}`}>
            <p>{flash.text}</p>
            {flash.password && (
              <p className="mt-1.5 flex flex-wrap items-center gap-2">
                <code className="rounded bg-white px-2 py-0.5 font-mono text-[0.95rem] font-bold tracking-wide text-plum-deep select-all">{flash.password}</code>
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(flash.password!)}
                  className="rounded-md px-2 py-0.5 text-[0.78rem] font-semibold text-plum ring-1 ring-line hover:bg-white"
                >
                  Copy
                </button>
              </p>
            )}
          </div>
        )}
        <ul className="divide-y divide-line">
          {users.map((u) => (
            // Initials, name + email, last sign-in, role pill (a dropdown), then labelled actions.
            <li key={u.id} className={`flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-2.5 ${u.active ? '' : 'opacity-70'}`}>
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-blush-light text-[0.74rem] font-bold text-plum-deep">
                {initials(u.name)}
              </span>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-[0.9rem] font-semibold">
                  {u.name} {u.id === meId && <span className="text-[0.74rem] font-normal text-muted">(you)</span>}
                </p>
                <p className="truncate text-[0.76rem] text-muted">
                  {u.mobile && <>{u.mobile} · </>}
                  {u.email}
                  <span className="@4xl:hidden"> · {u.active ? fmt(u.lastLoginAt) : 'Deactivated'}</span>
                </p>
              </div>
              <span className="hidden w-32 shrink-0 text-[0.74rem] text-muted @4xl:block" title="Last sign-in">
                {u.active ? fmt(u.lastLoginAt) : <span className="font-semibold text-danger">Deactivated</span>}
              </span>
              <span className="relative shrink-0">
                <select
                  aria-label={`Role for ${u.name}`}
                  value={u.role}
                  disabled={busy || u.id === meId}
                  onChange={(e) => {
                    // The select is controlled, so it keeps showing the saved role until Yes is pressed.
                    const next = e.target.value as AdminRole;
                    setConfirm({
                      title: `Change ${u.name}'s role?`,
                      body: (
                        <>
                          From <strong>{ROLE_LABELS[u.role]}</strong> to <strong>{ROLE_LABELS[next]}</strong>. What they can open changes the next time a page loads.
                        </>
                      ),
                      yes: 'Yes, change role',
                      onYes: () => act(send(`/api/admin/users/${u.id}`, 'PATCH', { role: next }), () => `${u.name} is now ${ROLE_LABELS[next]}.`),
                    });
                  }}
                  className={`w-[10.4rem]cursor-pointer appearance-none rounded-full py-1 pr-6 pl-3 text-[0.76rem] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-plum disabled:cursor-default ${ROLE_TONE[u.role]}`}
                >
                  {ADMIN_ROLES.map((r) => (
                    <option key={r} value={r} className="bg-white text-ink">
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
                {u.id !== meId && (
                  <svg aria-hidden="true" viewBox="0 0 10 6" className="pointer-events-none absolute top-1/2 right-2.5 w-2 -translate-y-1/2 opacity-70">
                    <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" className={ROLE_TONE[u.role].includes('text-cream') ? 'text-cream' : ''} />
                  </svg>
                )}
              </span>
              <div className="flex shrink-0 justify-end gap-1.5 max-@xl:w-full">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    setConfirm({
                      title: `Reset ${u.name}'s password?`,
                      body: `A new password will be emailed to ${u.email}. Their current password stops working and they are signed out.`,
                      yes: 'Yes, reset',
                      onYes: () => act(send(`/api/admin/users/${u.id}/reset-password`, 'POST'), (r) => passwordNote(r, u.email, `New password set for ${u.name}.`)),
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[0.78rem] font-semibold text-plum ring-1 ring-line transition hover:bg-blush-light disabled:opacity-50"
                >
                  <Icon name="lock" size={14} /> Reset password
                </button>
                {u.id !== meId ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      setConfirm({
                        title: u.active ? `Deactivate ${u.name}?` : `Reactivate ${u.name}?`,
                        body: u.active ? 'They are signed out and can’t sign in until the account is reactivated.' : 'They can sign in again with their current password.',
                        yes: u.active ? 'Yes, deactivate' : 'Yes, reactivate',
                        danger: u.active,
                        onYes: () =>
                          act(send(`/api/admin/users/${u.id}`, 'PATCH', { active: !u.active }), () => (u.active ? `${u.name} is deactivated.` : `${u.name} is active again.`)),
                      })
                    }
                    className={`inline-flex w-[6.9rem] items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[0.78rem] font-semibold ring-1 transition disabled:opacity-50 ${
                      u.active ? 'text-danger ring-danger/30 hover:bg-[#F6E3E5]' : 'text-ok ring-ok/30 hover:bg-[#E4F1E8]'
                    }`}
                  >
                    <Icon name={u.active ? 'close' : 'check'} size={14} /> {u.active ? 'Deactivate' : 'Reactivate'}
                  </button>
                ) : (
                  <span className="w-[6.9rem]" aria-hidden="true" />
                )}
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <CardTitle>Add a staff member</CardTitle>
        <form onSubmit={create} className="grid gap-3.5 px-5 py-4">
          <div>
            <label htmlFor="u-name" className="label !text-[0.8rem]">
              Name
            </label>
            <input id="u-name" name="name" required minLength={2} autoComplete="off" className="field !min-h-9 !py-1 !text-[0.84rem]" />
          </div>
          <div>
            <label htmlFor="u-mobile" className="label !text-[0.8rem]">
              Mobile <span className="font-normal text-muted">(optional)</span>
            </label>
            <input id="u-mobile" name="mobile" {...PHONE_INPUT} onChange={sanitizePhoneEvent} autoComplete="off" placeholder="10-digit number" className="field !min-h-9 !py-1 !text-[0.84rem]" />
          </div>
          <div>
            <label htmlFor="u-email" className="label !text-[0.8rem]">
              Email
            </label>
            <input id="u-email" name="email" type="email" required autoComplete="off" className="field !min-h-9 !py-1 !text-[0.84rem]" />
          </div>
          <div>
            <label htmlFor="u-role" className="label !text-[0.8rem]">
              Role
            </label>
            <select id="u-role" name="role" value={role} onChange={(e) => setRole(e.target.value as AdminRole)} className="field !min-h-9 !py-1 !text-[0.84rem]">
              {ADMIN_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
          <p className="rounded-lg bg-blush-light/70 px-3 py-2 text-[0.78rem] leading-snug text-ink-soft">
            Password is auto-generated and emailed. They can change it with the lock icon next to their name.
          </p>
          <button type="submit" disabled={busy} className="btn btn-plum justify-center !min-h-9 !text-[0.86rem]">
            {busy ? 'Creating…' : 'Create account & email password'}
          </button>
        </form>
      </Card>
      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}
