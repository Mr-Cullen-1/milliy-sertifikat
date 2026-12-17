'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { btn, type BtnVariant } from './ui';
import { ICONS } from './icons';

/**
 * Tugma bilan ochiladigan oyna (native <dialog>: Esc yopadi, fokus oyna ichida qoladi).
 * Ichidagi shakl o'z amalini bajaradi; oyna qayta ochilganda shakl yangidan chiziladi.
 */
export function Modal({ label, title, description, variant = 'secondary', size = 'md', icon, children }: { label: string; title: string; description?: ReactNode; variant?: BtnVariant; size?: 'md' | 'sm'; icon?: keyof typeof ICONS; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const Icon = icon ? ICONS[icon] : null;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={btn(variant, size)}>
        {Icon && <Icon width={16} height={16} />}
        {label}
      </button>
      <dialog
        ref={ref}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === ref.current) setOpen(false);
        }}
        aria-labelledby="modal-title"
        className="m-auto w-[min(92vw,520px)] rounded-2xl border border-line-strong bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
      >
        {open && (
          <div className="flex flex-col gap-4 p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <h2 id="modal-title" className="font-heading text-[20px] leading-7 font-semibold">
                  {title}
                </h2>
                {description && <p className="text-[14px] leading-6 font-medium text-muted">{description}</p>}
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Yopish" className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-ink">
                <ICONS.close width={18} height={18} />
              </button>
            </div>
            {children}
          </div>
        )}
      </dialog>
    </>
  );
}
