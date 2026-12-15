'use client';

import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';

/**
 * "Print slip" without leaving the page: loads the half-A4 slip (/admin/slip?id=…) in a hidden frame
 * and opens the browser's print dialog for it straight away.
 */
export function PrintSlipButton({ id, className, iconSize = 14 }: { id: string; className?: string; iconSize?: number }) {
  const [busy, setBusy] = useState(false);

  function print() {
    if (busy) return;
    setBusy(true);
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    // Off screen but full A4 width, so the slip lays out exactly as it prints.
    frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:210mm;height:297mm;border:0;visibility:hidden';
    let done = false;
    const cleanup = () => {
      if (done) return;
      done = true;
      setBusy(false);
      setTimeout(() => frame.remove(), 500);
    };
    frame.onload = async () => {
      const w = frame.contentWindow;
      // The slip is drawn in the browser just after the page loads: wait for it (up to 10 s).
      for (let i = 0; i < 100 && w && !w.document.querySelector('[data-slip], [data-live-missing]'); i++) await new Promise((r) => setTimeout(r, 100));
      if (!w || !w.document.querySelector('[data-slip]')) {
        // Not allowed (e.g. not paid yet) or signed out: never print a wrong page.
        cleanup();
        window.alert('This slip cannot be printed right now. Please refresh the page and try again.');
        return;
      }
      w.addEventListener('afterprint', cleanup);
      // Let fonts settle, then print. print() blocks in most browsers until the dialog closes.
      setTimeout(() => {
        w.focus();
        w.print();
        setTimeout(cleanup, 1000);
      }, 250);
    };
    frame.src = `/admin/slip/?id=${id}`;
    document.body.appendChild(frame);
  }

  return (
    <button type="button" onClick={print} disabled={busy} className={className}>
      <Icon name="download" size={iconSize} /> {busy ? 'Preparing…' : 'Print slip'}
    </button>
  );
}
