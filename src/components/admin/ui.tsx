import type { BookingStatus, DisplayStatus, PaymentStatus } from '@/core/domain';
import { BOOKING_STATUS_LABELS, PAYMENT_STATUS_LABELS } from '@/core/booking/status';

export const STATUS_TONE: Record<DisplayStatus, string> = {
  ONLINE: 'bg-[#E6EEF8] text-[#2D4F7C] ring-[#2D4F7C]/20',
  OFFLINE: 'bg-gold-soft text-warn ring-warn/25',
  PENDING: 'bg-gold-soft text-warn ring-warn/25',
  PAYMENT_PENDING: 'bg-gold-soft text-warn ring-warn/25',
  CONFIRMED: 'bg-[#E4F1E8] text-ok ring-ok/25',
  RESCHEDULED: 'bg-[#E6EEF8] text-[#2D4F7C] ring-[#2D4F7C]/20',
  COMPLETED: 'bg-plum/10 text-plum-deep ring-plum/20',
  CANCELLED: 'bg-[#F6E3E5] text-danger ring-danger/20',
  NO_SHOW: 'bg-[#EFEAEA] text-ink-soft ring-line',
  REFUND_PENDING: 'bg-gold-soft text-warn ring-warn/25',
  REFUNDED: 'bg-[#EFEAEA] text-ink-soft ring-line',
};

const EXTRA_LABELS = { ONLINE: 'Online', OFFLINE: 'Offline' } as const;

/** Pass `displayStatus(a)` to show Online / Offline for a Confirmed booking that still has money due. */
export function StatusBadge({ status, small }: { status: DisplayStatus; small?: boolean }) {
  const size = small ? 'px-2 py-px text-[0.68rem]' : 'px-2.5 py-0.5 text-[0.74rem]';
  return (
    <span className={`inline-flex items-center rounded-full ${size} font-semibold whitespace-nowrap ring-1 ${STATUS_TONE[status]}`}>
      {status === 'ONLINE' || status === 'OFFLINE' ? EXTRA_LABELS[status] : BOOKING_STATUS_LABELS[status as BookingStatus]}
    </span>
  );
}

export function PaymentBadge({ status }: { status?: PaymentStatus }) {
  if (!status) return <span className="text-[0.8rem] text-muted">—</span>;
  const tone = status === 'PAID' ? 'text-ok' : status === 'FAILED' ? 'text-danger' : status === 'REFUNDED' ? 'text-ink-soft' : 'text-warn';
  return <span className={`text-[0.8rem] font-semibold ${tone}`}>{PAYMENT_STATUS_LABELS[status]}</span>;
}

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-paper shadow-[var(--shadow-card)] ring-1 ring-line ${className}`}>{children}</div>;
}

export function CardTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
      <h2 className="text-[0.98rem] font-bold text-plum-deep">{children}</h2>
      {aside}
    </div>
  );
}

export function PageHeader({ kicker, title, intro, actions }: { kicker: string; title: React.ReactNode; intro?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="text-[0.72rem] font-bold tracking-[0.18em] text-gold-ink uppercase">{kicker}</p>
        <h1 className="mt-1 text-[1.6rem] leading-tight font-bold tracking-[-0.02em] text-plum-deep">{title}</h1>
        {intro && <p className="mt-1 max-w-4xl text-[0.9rem] text-muted">{intro}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Compact figure tile: coloured bar on the left, small label, value with the hint beside it. */
export function Stat({ label, value, hint, tone = 'text-plum-deep', accent = 'bg-plum/40' }: { label: string; value: React.ReactNode; hint?: React.ReactNode; tone?: string; accent?: string }) {
  return (
    <Card className="relative overflow-hidden py-2 pr-3 pl-4">
      <span aria-hidden className={`absolute inset-y-2 left-0 w-[3px] rounded-r-full ${accent}`} />
      <p className="truncate text-[0.66rem] font-semibold tracking-[0.06em] text-muted uppercase">{label}</p>
      <p className="mt-0.5 flex min-w-0 items-baseline gap-2">
        <span className={`text-[1.15rem] leading-tight font-bold tracking-[-0.01em] tabular-nums ${tone}`}>{value}</span>
        {hint && <span className="truncate text-[0.7rem] text-muted" title={typeof hint === 'string' ? hint : undefined}>{hint}</span>}
      </p>
    </Card>
  );
}
