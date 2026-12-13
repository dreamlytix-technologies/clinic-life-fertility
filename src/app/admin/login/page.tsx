import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/admin/LoginForm';
import { ArchArt } from '@/components/ui/Art';
import { Icon, LogoMark } from '@/components/ui/Icon';
import { currentAdmin } from '@/lib/admin';
import { LOGIN_POINTS } from '@/data';

export const metadata = { title: 'Sign in' };

export default async function AdminLoginPage() {
  if (await currentAdmin()) redirect('/admin');
  const year = new Date().getFullYear();

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* Brand panel (large screens) */}
      <aside className="relative hidden overflow-hidden bg-plum-deep text-cream lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div aria-hidden className="pointer-events-none absolute -top-40 -left-40 size-[30rem] rounded-full bg-plum/70 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -right-24 -bottom-32 size-[26rem] rounded-full bg-gold/15 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <LogoMark size={44} tone="dark" />
          <div className="leading-tight">
            <p className="font-display text-[1.25rem] font-bold tracking-[-0.015em]">Life Fertility Centre</p>
            <p className="text-[0.66rem] font-bold tracking-[0.24em] text-gold-pale uppercase">Staff panel</p>
          </div>
        </div>

        <div className="relative grid items-center gap-10 xl:grid-cols-[minmax(0,1fr)_14rem]">
          <div>
            <h2 className="font-display text-[2.4rem] leading-[1.1] font-bold tracking-[-0.02em] xl:text-[2.8rem]">
              Caring for every
              <br />
              <span className="text-gold-pale italic">step of the journey.</span>
            </h2>
            <ul className="mt-8 grid gap-3.5">
              {LOGIN_POINTS.map((p) => (
                <li key={p.text} className="flex items-center gap-3 text-[0.95rem] text-cream/85">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-cream/10 text-gold-pale ring-1 ring-cream/15">
                    <Icon name={p.icon} size={16} />
                  </span>
                  {p.text}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative mx-auto hidden w-full max-w-[14rem] xl:block">
            <span aria-hidden className="arch-keyline" />
            <div className="arch relative aspect-[4/5.4]">
              <ArchArt variant="plum" />
            </div>
          </div>
        </div>

        <p className="relative text-[0.78rem] text-cream/55">© {year} Life Fertility Centre, Malda</p>
      </aside>

      {/* Sign-in */}
      <main className="relative flex items-center justify-center overflow-hidden px-4 py-12 sm:px-8">
        <div aria-hidden className="pointer-events-none absolute -top-32 -right-32 size-[22rem] rounded-full bg-blush/70 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-24 size-[20rem] rounded-full bg-gold-soft blur-3xl" />

        <div className="relative w-full max-w-[24rem]">
          {/* Small-screen brand */}
          <div className="mb-8 flex flex-col items-center text-center lg:hidden">
            <LogoMark size={52} />
            <p className="mt-3 font-display text-[1.35rem] font-bold tracking-[-0.015em] text-plum-deep">Life Fertility Centre</p>
            <p className="mt-1 text-[0.68rem] font-bold tracking-[0.24em] text-gold-ink uppercase">Staff panel</p>
          </div>

          <div className="rounded-[1.4rem] bg-paper/95 p-7 shadow-[var(--shadow-float)] ring-1 ring-line backdrop-blur sm:p-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-2.5 py-1 text-[0.68rem] font-bold tracking-[0.14em] text-gold-ink uppercase">
              <Icon name="lock" size={11} /> Staff only
            </span>
            <h1 className="mt-3 font-display text-[1.7rem] leading-tight font-bold tracking-[-0.02em] text-plum-deep">Welcome back</h1>
            <p className="mt-1 text-[0.9rem] text-muted">Sign in with your clinic email to continue.</p>
            <LoginForm />
          </div>

          <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-[0.78rem] text-muted">
            <Icon name="shield" size={13} className="text-gold-ink" /> Forgot your password? Ask the clinic admin to reset it.
          </p>
        </div>
      </main>
    </div>
  );
}
