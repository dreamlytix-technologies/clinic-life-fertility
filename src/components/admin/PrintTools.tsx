'use client';

import { useEffect } from 'react';
import { Icon } from '@/components/ui/Icon';

/** Print button + optional auto-print (?print=1). Hidden when printing. */
export function PrintTools({ auto, backHref }: { auto: boolean; backHref: string }) {
  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(() => window.print(), 400);
    return () => clearTimeout(t);
  }, [auto]);
  return (
    <div className="no-print mx-auto flex max-w-[210mm] items-center justify-between gap-3 px-1 py-4">
      <a href={backHref} className="inline-flex items-center gap-1.5 text-[0.86rem] font-semibold text-plum hover:underline">
        <Icon name="arrowLeft" size={14} /> Back to booking
      </a>
      <button type="button" onClick={() => window.print()} className="btn btn-plum !min-h-10 !px-5">
        <Icon name="download" size={17} /> Print / Save PDF
      </button>
    </div>
  );
}
