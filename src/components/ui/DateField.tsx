'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';

/**
 * The app's date picker: a field-styled button that opens a small month calendar,
 * replacing the browser's own `<input type="date">` everywhere in the admin.
 *
 * Works controlled (`value` + `onChange`) or uncontrolled (`defaultValue`). With `name`
 * it posts a plain `YYYY-MM-DD` value, so it drops into GET filter forms and FormData forms.
 */

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const pad = (n: number) => String(n).padStart(2, '0');
const monthOf = (iso: string) => iso.slice(0, 7);

function shiftMonth(month: string, by: number) {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}

function shiftDay(iso: string, by: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + by);
  return d.toISOString().slice(0, 10);
}

const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { ...opts, timeZone: 'UTC' });

function monthCells(month: string): (string | null)[] {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: first }, () => null);
  for (let d = 1; d <= count; d++) cells.push(`${month}-${pad(d)}`);
  while (cells.length % 7) cells.push(null);
  return cells;
}

/** Today in the clinic's timezone (India). */
function clinicToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

export interface DateFieldProps {
  id?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (iso: string) => void;
  min?: string;
  max?: string;
  required?: boolean;
  placeholder?: string;
  'aria-label'?: string;
  /** Sizing for the trigger (height, width, font size), e.g. "!min-h-8 !text-[0.82rem]". */
  className?: string;
  /** Which edge the calendar lines up with. Use "right" near the right side of the screen. */
  align?: 'left' | 'right';
  /** Submit the surrounding form as soon as a date is picked (for filter bars). */
  submitOnPick?: boolean;
}

export function DateField({
  id,
  name,
  value,
  defaultValue = '',
  onChange,
  min,
  max,
  required,
  placeholder = 'Pick a date',
  'aria-label': ariaLabel,
  className = '',
  align = 'left',
  submitOnPick,
}: DateFieldProps) {
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const [open, setOpen] = useState(false);
  const today = clinicToday();
  const [month, setMonth] = useState(() => monthOf(current || today));
  const [focus, setFocus] = useState(current || today);
  const wrap = useRef<HTMLDivElement>(null);
  const hidden = useRef<HTMLInputElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const popId = useId();

  const allowed = (iso: string) => (!min || iso >= min) && (!max || iso <= max);

  // Uncontrolled: follow a new default (e.g. the page moved to another day with the ← / → links).
  useEffect(() => {
    if (value === undefined) setInner(defaultValue);
  }, [value, defaultValue]);

  // Uncontrolled: go back to the default when the surrounding form is reset.
  useEffect(() => {
    const form = hidden.current?.form;
    if (!form || value !== undefined) return;
    const onReset = () => setInner(defaultValue);
    form.addEventListener('reset', onReset);
    return () => form.removeEventListener('reset', onReset);
  }, [value, defaultValue]);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  // Keep keyboard focus on the highlighted day while open.
  useEffect(() => {
    if (open) grid.current?.querySelector<HTMLButtonElement>(`[data-iso="${focus}"]`)?.focus();
  }, [open, focus, month]);

  function show() {
    const start = current || (min && today < min ? min : today);
    setMonth(monthOf(start));
    setFocus(start);
    setOpen(true);
  }

  function pick(iso: string) {
    if (iso && !allowed(iso)) return;
    if (value === undefined) setInner(iso);
    onChange?.(iso);
    setOpen(false);
    if (submitOnPick && hidden.current?.form) {
      // Let React write the hidden value first.
      const form = hidden.current.form;
      setTimeout(() => form.requestSubmit(), 0);
    }
  }

  function moveFocus(by: number) {
    const next = shiftDay(focus, by);
    setFocus(next);
    if (monthOf(next) !== month) setMonth(monthOf(next));
  }

  function onGridKey(e: React.KeyboardEvent) {
    const keys: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (e.key in keys) {
      e.preventDefault();
      moveFocus(keys[e.key]!);
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      const m = shiftMonth(month, e.key === 'PageUp' ? -1 : 1);
      setMonth(m);
      setFocus(`${m}-${focus.slice(8, 10) > '28' ? '28' : focus.slice(8, 10)}`);
    }
  }

  const canPrev = !min || shiftMonth(month, -1) >= monthOf(min);
  const canNext = !max || shiftMonth(month, 1) <= monthOf(max);
  const nav =
    'grid size-7 place-items-center rounded-full text-plum-deep ring-1 ring-line transition hover:bg-plum hover:text-cream hover:ring-plum disabled:pointer-events-none disabled:opacity-30';

  return (
    <div ref={wrap} className="relative" onKeyDown={(e) => e.key === 'Escape' && open && (e.stopPropagation(), setOpen(false))}>
      {name && (
        <input
          ref={hidden}
          name={name}
          value={current}
          required={required}
          onChange={() => {}}
          tabIndex={-1}
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-0"
        />
      )}
      <button
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? popId : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        className={`field relative flex items-center gap-2 text-left ${open ? '!border-plum ring-2 ring-plum/15' : ''} ${className}`}
      >
        <Icon name="calendar" size={15} className="shrink-0 text-gold-ink" />
        <span className={`min-w-0 flex-1 truncate tabular-nums ${current ? 'text-ink' : 'text-muted'}`}>
          {current ? fmt(current, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : placeholder}
        </span>
      </button>

      {open && (
        <div
          id={popId}
          role="dialog"
          aria-label="Choose a date"
          className={`absolute top-full z-50 mt-1.5 w-[17.5rem] rounded-2xl bg-paper p-3 shadow-[0_18px_40px_-12px_rgba(60,20,50,0.35)] ring-1 ring-line ${align === 'right' ? 'right-0' : 'left-0'}`}
        >
          <div className="flex items-center justify-between gap-2 px-1">
            <button type="button" className={nav} disabled={!canPrev} onClick={() => setMonth((m) => shiftMonth(m, -1))} aria-label="Previous month">
              <Icon name="arrowLeft" size={13} />
            </button>
            <p className="text-[0.92rem] font-bold text-plum-deep" aria-live="polite">
              {fmt(`${month}-01`, { month: 'long', year: 'numeric' })}
            </p>
            <button type="button" className={nav} disabled={!canNext} onClick={() => setMonth((m) => shiftMonth(m, 1))} aria-label="Next month">
              <Icon name="arrow" size={13} />
            </button>
          </div>

          <div ref={grid} role="grid" onKeyDown={onGridKey} className="mt-2.5 grid grid-cols-7 gap-0.5 text-center">
            {WEEKDAYS.map((w, i) => (
              <span key={w} aria-hidden className={`pb-1 text-[0.64rem] font-bold tracking-[0.1em] uppercase ${i === 0 ? 'text-gold-ink' : 'text-muted'}`}>
                {w}
              </span>
            ))}
            {monthCells(month).map((iso, i) => {
              if (!iso) return <span key={`b${i}`} aria-hidden />;
              const ok = allowed(iso);
              const sel = iso === current;
              const isToday = iso === today;
              const sunday = i % 7 === 0;
              return (
                <button
                  key={iso}
                  type="button"
                  data-iso={iso}
                  tabIndex={iso === focus ? 0 : -1}
                  disabled={!ok}
                  aria-pressed={sel}
                  aria-label={`${fmt(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${isToday ? ', today' : ''}`}
                  onClick={() => pick(iso)}
                  className={`relative mx-auto grid size-8 place-items-center rounded-full text-[0.84rem] tabular-nums transition outline-none focus-visible:ring-2 focus-visible:ring-plum/50 disabled:cursor-default disabled:text-ink-soft/25 ${
                    sel ? 'bg-plum font-bold text-cream' : isToday ? 'font-bold text-plum-deep ring-1 ring-gold/70 hover:bg-blush-light' : `${sunday ? 'text-gold-ink' : 'text-ink'} hover:bg-blush-light`
                  }`}
                >
                  {Number(iso.slice(8))}
                </button>
              );
            })}
          </div>

          <div className="mt-2 flex items-center justify-between border-t border-line px-1 pt-2 text-[0.76rem] font-semibold">
            <button type="button" disabled={!allowed(today)} onClick={() => pick(today)} className="rounded-md px-2 py-1 text-plum hover:bg-blush/40 disabled:opacity-30">
              Today
            </button>
            {!required && current ? (
              <button type="button" onClick={() => pick('')} className="rounded-md px-2 py-1 text-muted hover:text-danger">
                Clear
              </button>
            ) : (
              <button type="button" onClick={() => setOpen(false)} className="rounded-md px-2 py-1 text-muted hover:text-plum">
                Close
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
