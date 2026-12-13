import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';

/** Page numbers to show: first, last, current ±1, with null for a gap ("…"). */
export function pageList(page: number, pages: number): (number | null)[] {
  const keep = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const sorted = [...keep].sort((a, b) => a - b);
  return sorted.flatMap((n, i) => (i > 0 && n - sorted[i - 1]! > 1 ? [null, n] : [n]));
}

/** Work out the current page from ?page= and slice the list. */
export function paginate<T>(all: T[], pageParam: string | string[] | undefined, size: number) {
  const raw = Array.isArray(pageParam) ? pageParam[0] : pageParam;
  const pages = Math.max(1, Math.ceil(all.length / size));
  const page = Math.min(pages, Math.max(1, Number.parseInt(raw ?? '', 10) || 1));
  const start = (page - 1) * size;
  return { page, pages, start, items: all.slice(start, start + size), total: all.length };
}

/**
 * "Showing 1–20 of 87 bookings" with ‹ 1 2 … 5 › links, for the bottom of a table card.
 * `href(n)` builds the link for page n.
 */
export function Pager({
  page,
  pages,
  start,
  shown,
  total,
  unit,
  href,
}: {
  page: number;
  pages: number;
  start: number;
  shown: number;
  total: number;
  unit: [string, string];
  href: (n: number) => string;
}) {
  if (total === 0) return null;
  const box = 'grid h-8 min-w-8 place-items-center rounded-lg px-2 text-[0.8rem] font-semibold tabular-nums ring-1';
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-2.5">
      <p className="text-[0.8rem] text-muted">
        Showing {start + 1}–{start + shown} of {total} {total === 1 ? unit[0] : unit[1]}
      </p>
      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center gap-1">
          {page > 1 ? (
            <Link href={href(page - 1)} className={`${box} text-plum ring-line hover:bg-blush/40`} aria-label="Previous page">
              <Icon name="arrowLeft" size={14} />
            </Link>
          ) : (
            <span className={`${box} text-muted/50 ring-line`} aria-hidden>
              <Icon name="arrowLeft" size={14} />
            </span>
          )}
          {pageList(page, pages).map((n, i) =>
            n === null ? (
              <span key={`gap-${i}`} className="px-1 text-[0.8rem] text-muted">
                …
              </span>
            ) : n === page ? (
              <span key={n} aria-current="page" className={`${box} bg-plum-deep text-cream ring-plum-deep`}>
                {n}
              </span>
            ) : (
              <Link key={n} href={href(n)} className={`${box} bg-paper text-ink-soft ring-line hover:bg-blush/40`}>
                {n}
              </Link>
            ),
          )}
          {page < pages ? (
            <Link href={href(page + 1)} className={`${box} text-plum ring-line hover:bg-blush/40`} aria-label="Next page">
              <Icon name="arrow" size={14} />
            </Link>
          ) : (
            <span className={`${box} text-muted/50 ring-line`} aria-hidden>
              <Icon name="arrow" size={14} />
            </span>
          )}
        </nav>
      )}
    </div>
  );
}
