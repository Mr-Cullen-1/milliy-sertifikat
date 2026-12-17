'use client';

import { useRouter } from 'next/navigation';
import { useActionState, useEffect, useRef, useState, type ReactNode } from 'react';
import type { ActionState } from '@/app/admin/actions';
import { btn, type BtnVariant } from './ui';
import { useToast } from './toast';

type ServerAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

interface Props {
  action: ServerAction;
  /** yashirin maydonlar (id, holat va h.k.) */
  fields: Record<string, string>;
  /** tugma matni */
  label: string;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  variant?: BtnVariant;
  size?: 'md' | 'sm';
  /** xavfli amal: tasdiqlash tugmasi qizil */
  danger?: boolean;
  /** shu so'z yozilmaguncha tasdiqlab bo'lmaydi (qaytarib bo'lmaydigan amallar) */
  requireText?: string;
  /** oynaning ichidagi qo'shimcha maydonlar (izoh va h.k.) */
  children?: ReactNode;
  /** amal muvaffaqiyatli bo'lgach o'tiladigan manzil (o'chirishdan keyin) */
  redirectTo?: string;
  /** oyna ochiladi (sababi ko'rinadi), lekin tasdiqlash tugmasi yopiq */
  confirmDisabled?: boolean;
}

/**
 * Tasdiqlash oynasi bilan server amali. `window.confirm` o'rniga: oqibatini tushuntiradi, xatoni oyna ichida ko'rsatadi,
 * muvaffaqiyatda bildirishnoma chiqaradi va sahifa ma'lumotini yangilaydi.
 */
export function ConfirmAction({ action, fields, label, title, description, confirmLabel, variant = 'secondary', size = 'sm', danger, requireText, children, redirectTo, confirmDisabled }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={btn(variant, size)}>
        {label}
      </button>
      <dialog
        ref={ref}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === ref.current) setOpen(false);
        }}
        aria-labelledby="confirm-title"
        className="m-auto w-[min(92vw,460px)] rounded-2xl border border-line-strong bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
      >
        {open && (
          <ConfirmBody
            action={action}
            fields={fields}
            title={title}
            description={description}
            confirmLabel={confirmLabel ?? label}
            danger={danger}
            requireText={requireText}
            redirectTo={redirectTo}
            confirmDisabled={confirmDisabled}
            onClose={() => setOpen(false)}
          >
            {children}
          </ConfirmBody>
        )}
      </dialog>
    </>
  );
}

function ConfirmBody({
  action,
  fields,
  title,
  description,
  confirmLabel,
  danger,
  requireText,
  redirectTo,
  confirmDisabled,
  onClose,
  children,
}: Omit<Props, 'label' | 'variant' | 'size'> & { confirmLabel: string; onClose: () => void }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, {});
  const [typed, setTyped] = useState('');
  const router = useRouter();
  const toast = useToast();
  const handled = useRef<unknown>(null);

  useEffect(() => {
    if (!state.message || handled.current === state) return;
    handled.current = state;
    if (state.ok) {
      toast({ tone: 'ok', message: state.message });
      onClose();
      if (redirectTo) router.push(redirectTo);
      else router.refresh();
    }
  }, [state, toast, onClose, router, redirectTo]);

  const blocked = pending || !!confirmDisabled || (!!requireText && typed.trim().toLowerCase() !== requireText.toLowerCase());

  return (
    <form action={formAction} className="flex flex-col gap-4 p-5">
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <div className="flex flex-col gap-1.5">
        <h2 id="confirm-title" className="font-heading text-[19px] leading-7 font-semibold">
          {title}
        </h2>
        {description && <div className="text-[14px] leading-6 font-medium text-muted">{description}</div>}
      </div>
      {children}
      {requireText && (
        <label className="flex flex-col gap-1 text-[13px] font-bold text-muted">
          Tasdiqlash uchun <b className="text-ink">{requireText}</b> deb yozing
          <input
            name="confirm"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            className="h-9 rounded-lg border border-line-strong px-2.5 text-[14px] font-medium text-ink outline-none focus:border-accent"
          />
        </label>
      )}
      {state.ok === false && state.message && (
        <p role="alert" className="rounded-lg bg-danger/5 px-3 py-2 text-[13px] font-semibold text-danger">
          {state.message}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} className={btn('secondary')}>
          Bekor qilish
        </button>
        <button type="submit" disabled={blocked} className={btn(danger ? 'danger' : 'primary')}>
          {pending ? 'Bajarilmoqda…' : confirmLabel}
        </button>
      </div>
    </form>
  );
}
