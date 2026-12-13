'use client';

import { useEffect, useRef } from 'react';

export interface ConfirmRequest {
  title: string;
  body?: React.ReactNode;
  /** Text on the Yes button (default "Yes"). */
  yes?: string;
  /** Red Yes button for actions like deactivating. */
  danger?: boolean;
  onYes: () => void;
}

/**
 * Yes / No popup for staff-panel actions, in place of the browser's confirm().
 * Built on <dialog>, so focus stays inside and Escape (or the backdrop) means No.
 */
export function ConfirmDialog({ request, onClose }: { request: ConfirmRequest | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (request && !d.open) d.showModal();
    if (!request && d.open) d.close();
  }, [request]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="confirm-title"
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl bg-paper p-0 text-ink shadow-[0_30px_80px_-30px_rgb(46_21_48/0.6)] ring-1 ring-line backdrop:bg-plum-deep/45 backdrop:backdrop-blur-[2px]"
    >
      {request && (
        <div className="p-5">
          <h2 id="confirm-title" className="text-[1.02rem] font-bold text-plum-deep">
            {request.title}
          </h2>
          {request.body && <div className="mt-1.5 text-[0.86rem] leading-relaxed text-ink-soft">{request.body}</div>}
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-[0.84rem] font-semibold text-ink-soft ring-1 ring-line transition hover:bg-blush-light">
              No
            </button>
            <button
              type="button"
              autoFocus
              onClick={() => {
                const go = request.onYes;
                onClose();
                go();
              }}
              className={`rounded-lg px-4 py-2 text-[0.84rem] font-semibold text-cream transition ${request.danger ? 'bg-danger hover:brightness-95' : 'bg-plum hover:bg-plum-deep'}`}
            >
              {request.yes ?? 'Yes'}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
