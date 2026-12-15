'use client';

import { Icon } from '@/components/ui/Icon';
import { bookingsCsv, listRange } from '@/core/admin/reports';
import { demoStore } from '@/demo/store';

/** Saves the bookings of the period as a CSV file (opens in Excel / Google Sheets). */
export function ExportButton({ from, to }: { from: string; to: string }) {
  async function download() {
    const csv = bookingsCsv(await listRange(await demoStore(), from, to));
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `bookings-${from}-to-${to}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <button type="button" onClick={() => void download()} className="btn btn-plum !min-h-10 !px-5">
      <Icon name="download" size={17} /> Download Excel (CSV)
    </button>
  );
}
