import { addDaysISO } from '@/core/booking/time';
import { RangeSelect } from './RangeSelect';

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

/** Dropdown order; the first one is the default. */
export const RANGE_PRESETS = ['today', '7d', 'month', 'lastmonth', 'year'] as const;
export type RangePreset = (typeof RANGE_PRESETS)[number];

export const RANGE_LABELS: Record<RangePreset, string> = {
  today: 'Today',
  '7d': 'Last 7 days',
  month: 'This month',
  lastmonth: 'Last month',
  year: 'This year',
};

function presetDates(p: RangePreset, today: string) {
  const monthStart = `${today.slice(0, 8)}01`;
  const lastMonthEnd = addDaysISO(monthStart, -1);
  switch (p) {
    case 'today':
      return { from: today, to: today };
    case '7d':
      return { from: addDaysISO(today, -6), to: today };
    case 'month':
      return { from: monthStart, to: today };
    case 'lastmonth':
      return { from: `${lastMonthEnd.slice(0, 8)}01`, to: lastMonthEnd };
    case 'year':
      return { from: `${today.slice(0, 4)}-01-01`, to: today };
  }
}

/** The period for Payments and Reports, from ?range=. Default: today. */
export function resolveRange(sp: Record<string, string | string[] | undefined>, today: string) {
  const r = one(sp.range);
  const preset: RangePreset = (RANGE_PRESETS as readonly string[]).includes(r) ? (r as RangePreset) : 'today';
  return { ...presetDates(preset, today), preset };
}

/** Page title for the chosen period, e.g. "Today · Thu, 26 Nov". */
export function rangeTitle(r: { from: string; to: string; preset: RangePreset }, fmt: (d: string) => string) {
  const dates = r.from === r.to ? fmt(r.from) : `${fmt(r.from)} – ${fmt(r.to)}`;
  return `${RANGE_LABELS[r.preset]} · ${dates}`;
}

/** Period dropdown shared by Payments and Reports (sits in the page header, beside Download). */
export function RangeFilter({ basePath, preset }: { basePath: string; preset: RangePreset }) {
  return <RangeSelect basePath={basePath} preset={preset} options={RANGE_PRESETS.map((value) => ({ value, label: RANGE_LABELS[value] }))} />;
}
