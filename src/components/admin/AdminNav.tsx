"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon, LogoMark, type IconName } from "@/components/ui/Icon";
import { can, ROLE_LABELS, type Permission } from "@/core/admin/roles";
import type { AdminRole } from "@/core/domain";
import { demoFetch } from "@/demo/api";
import { resetDemo } from "@/demo/store";
import { usePath } from "@/lib/usePath";
import { ChangePassword } from "./ChangePassword";
import { ConfirmDialog, type ConfirmRequest } from "./ConfirmDialog";

interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  match: (path: string) => boolean;
  badge?: number;
  /** Shown only to roles with this permission. */
  perm?: Permission;
}

export interface ShellUser {
  name: string;
  email: string;
  role: AdminRole;
}

/**
 * Staff panel frame: a fixed menu on the left (desktop) or a slide-in drawer
 * opened from the top bar (phones and tablets).
 */
export function AdminShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const path = usePath();
  const [open, setOpen] = useState(false);

  // Close the drawer after navigating, and on Escape.
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const sections: { title: string; items: NavItem[] }[] = (
    [
      {
        title: "Clinic",
        items: [
          {
            href: "/admin",
            label: "Dashboard",
            icon: "grid",
            match: (p) => p === "/admin",
          },
          {
            href: "/admin/appointments",
            label: "Appointments",
            icon: "calendar",
            match: (p) => p.startsWith("/admin/appointments"),
            perm: "bookings.view",
          },
          {
            href: "/admin/schedule",
            label: "Schedule",
            icon: "clock",
            match: (p) => p.startsWith("/admin/schedule"),
            perm: "schedule.edit",
          },
        ],
      },
      {
        title: "Payments & reports",
        items: [
          {
            href: "/admin/payments",
            label: "Payments",
            icon: "wallet",
            match: (p) => p.startsWith("/admin/payments"),
            perm: "payments.view",
          },
          {
            href: "/admin/reports",
            label: "Reports",
            icon: "list",
            match: (p) => p.startsWith("/admin/reports"),
            perm: "payments.view",
          },
        ],
      },
      {
        title: "Settings",
        items: [
          {
            href: "/admin/users",
            label: "Staff accounts",
            icon: "users",
            match: (p) => p.startsWith("/admin/users"),
            perm: "staff.manage",
          },
        ],
      },
    ] as { title: string; items: NavItem[] }[]
  )
    .map((s) => ({
      ...s,
      items: s.items.filter((i) => !i.perm || can(user.role, i.perm)),
    }))
    .filter((s) => s.items.length > 0);

  const menu = (
    <div className="flex h-full flex-col">
      <Link href="/admin" className="flex items-center gap-2.5 px-5 pt-5 pb-4">
        <LogoMark size={36} tone="dark" />
        <span className="leading-none">
          <span className="block font-display text-[1.05rem] font-bold text-cream">
            Life Fertility Centre
          </span>
          <span className="mt-1 block text-[0.6rem] font-bold tracking-[0.22em] text-gold-pale uppercase">
            Staff panel
          </span>
        </span>
      </Link>
      <span aria-hidden="true" className="mx-5 block h-px bg-cream/12" />

      <nav
        aria-label="Staff panel"
        className="flex-1 overflow-y-auto px-3 py-4"
      >
        {sections.map((s) => (
          <div key={s.title} className="mb-5">
            <p className="px-3 pb-2 text-[0.64rem] font-bold tracking-[0.2em] text-cream/45 uppercase">
              {s.title}
            </p>
            <ul className="grid gap-0.5">
              {s.items.map((item) => {
                const active = item.match(path);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.9rem] font-semibold transition ${
                        active
                          ? "bg-cream text-plum-deep shadow-[0_6px_18px_-10px_rgb(0_0_0/0.6)]"
                          : "text-cream/78 hover:bg-cream/10 hover:text-cream"
                      }`}
                    >
                      <Icon
                        name={item.icon}
                        size={19}
                        strokeWidth={1.8}
                        className={active ? "text-plum" : "text-gold-pale/90"}
                      />
                      <span className="flex-1">{item.label}</span>
                      {!!item.badge && (
                        <span
                          className={`min-w-6 rounded-full px-1.5 py-0.5 text-center text-[0.7rem] font-bold ${active ? "bg-plum text-cream" : "bg-gold text-plum-deep"}`}
                        >
                          {item.badge > 99 ? "99+" : item.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="relative m-3 overflow-hidden rounded-2xl bg-linear-to-br from-cream/[0.13] via-cream/[0.06] to-cream/[0.02] p-3 shadow-[0_12px_30px_-14px_rgb(0_0_0/0.55)] ring-1 ring-cream/15">
        {/* Soft gold glow in the corner. */}
        <span aria-hidden className="pointer-events-none absolute -top-10 -right-8 size-28 rounded-full bg-gold/25 blur-2xl" />
        {/* "Name (Role)": a long one wraps onto the next line so the role always shows; email below, on one line. */}
        <div className="relative flex min-w-0 items-center gap-3">
          <span className="relative shrink-0 rounded-full bg-linear-to-br from-gold-pale to-gold p-[2px] shadow-[0_4px_14px_-4px_rgb(201_162_94/0.7)]">
            <span className="grid size-10 place-items-center rounded-full bg-linear-to-br from-gold to-[#B8893F] text-[0.92rem] font-bold tracking-wide text-plum-deep ring-2 ring-plum-deep">
              {initials(user.name)}
            </span>
            {/* Signed-in dot. */}
            <span aria-hidden className="absolute right-0 bottom-0 size-3 rounded-full bg-[#5BC28A] ring-2 ring-plum-deep" />
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <span
              title={`${user.name} (${ROLE_LABELS[user.role]})`}
              className="block text-[0.9rem] font-bold break-words text-cream"
            >
              {user.name}{" "}
              <span className="text-[0.8rem] font-semibold whitespace-nowrap text-gold-pale">
                ({ROLE_LABELS[user.role]})
              </span>
            </span>
            <span title={user.email} className="mt-1 flex min-w-0 items-center gap-1 text-[0.72rem] text-cream/55">
              <Icon name="mail" size={12} className="shrink-0" />
              <span className="truncate">{user.email}</span>
            </span>
          </span>
        </div>
        {/* Profile (opens Change password) and Logout on one line, as a two-part pill. */}
        <ul className="relative -mx-1.5 mt-3 grid grid-cols-2 gap-1 rounded-xl bg-plum-deep/50 p-1 ring-1 ring-cream/10">
          <li>
            <ChangePassword />
          </li>
          <li>
            <SignOutButton />
          </li>
        </ul>
      </div>
    </div>
  );

  const current = sections.flatMap((s) => s.items).find((i) => i.match(path));

  return (
    <div className="min-h-dvh">
      {/* Desktop: fixed left menu */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 bg-plum-deep lg:block">
        {menu}
      </aside>

      {/* Phones / tablets: top bar + drawer */}
      <header className="no-print sticky top-0 z-30 flex items-center gap-3 bg-plum-deep px-4 py-3 text-cream lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="admin-drawer"
          className="grid size-10 place-items-center rounded-lg ring-1 ring-cream/25 transition hover:bg-cream/10"
        >
          <Icon name="menu" size={20} />
        </button>
        <Link href="/admin" className="flex items-center gap-2">
          <LogoMark size={28} tone="dark" />
          <span className="font-display text-[0.98rem] font-bold">
            {current?.label ?? "Staff panel"}
          </span>
        </Link>
        <span className="ml-auto grid size-9 place-items-center rounded-full bg-gold text-[0.82rem] font-bold text-plum-deep">
          {initials(user.name)}
        </span>
      </header>
      {open && (
        <div
          className="no-print fixed inset-0 z-40 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          id="admin-drawer"
        >
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-plum-deep/55 backdrop-blur-[2px]"
          />
          <aside className="absolute inset-y-0 left-0 w-[17rem] max-w-[85vw] bg-plum-deep shadow-2xl">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="absolute top-4 right-3 grid size-9 place-items-center rounded-lg text-cream/80 hover:bg-cream/10"
            >
              <Icon name="close" size={18} />
            </button>
            {menu}
          </aside>
        </div>
      )}

      {/* A page marked data-fit-screen (the dashboard) fills exactly one screen on desktop; its lists scroll inside their cards. */}
      <div className="lg:pl-64 lg:has-[[data-fit-screen]]:flex lg:has-[[data-fit-screen]]:h-dvh lg:has-[[data-fit-screen]]:flex-col">
        <p className="no-print shrink-0 bg-gold-soft px-4 py-2 text-center text-[0.8rem] font-medium text-warn">
          Demo: sample patients only. Your changes stay in this browser and
          start again each day.{" "}
          <button
            type="button"
            className="font-bold underline"
            onClick={() => {
              resetDemo();
              window.location.href = "/admin/login";
            }}
          >
            Reset demo
          </button>
        </p>
        <main className="px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:has-[[data-fit-screen]]:flex lg:has-[[data-fit-screen]]:min-h-0 lg:has-[[data-fit-screen]]:flex-1 lg:has-[[data-fit-screen]]:flex-col lg:has-[[data-fit-screen]]:py-5">
          {children}
        </main>
      </div>
    </div>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

/** One line of the profile menu at the bottom of the sidebar. */
const MENU_ROW =
  "flex w-full items-center justify-center gap-1.5 rounded-lg px-1.5 py-1.5 text-[0.78rem] font-semibold whitespace-nowrap transition disabled:opacity-60";
// Logout gets a soft rose tint on hover, so it reads as the "leave" action.
const MENU_BUTTON = `${MENU_ROW} text-cream/85 hover:bg-[#E46A7A]/20 hover:text-[#FFD3D9]`;

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState<ConfirmRequest | null>(null);

  async function signOut() {
    setBusy(true);
    await demoFetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
  }

  return (
    <>
      <ConfirmDialog request={ask} onClose={() => setAsk(null)} />
      <button
        type="button"
        disabled={busy}
        onClick={() =>
          setAsk({
            title: "Logout?",
            body: "You will need your email and password to sign in again.",
            yes: "Yes, logout",
            onYes: () => void signOut(),
          })
        }
        className={MENU_BUTTON}
      >
        <Icon name="logout" size={15} strokeWidth={1.9} />
        {busy ? "Logging out…" : "Logout"}
      </button>
    </>
  );
}
