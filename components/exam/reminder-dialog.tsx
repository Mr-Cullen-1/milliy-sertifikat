'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { finalizeAction } from '@/app/attempts/actions';
import { useT } from '@/components/i18n/provider';
import { Button } from '@/components/ui/button';
import { SubmitDialog } from './submit-dialog';

interface Props {
  id: string;
  title: string;
  minutesLeft: number;
  answered: number;
  unanswered: number;
  flagged: number;
}

// Oyna yopib qo'yilgach shu vaqt ichida qayta chiqmaydi (sahifalar orasida yurganda bezovta qilmaslik uchun).
const QUIET_MS = 3 * 60_000;

/** Tugallanmagan imtihon eslatmasi: Davom etish yoki Yakunlash (yakunlash imtihondagi bilan bir xil tasdiqlash oynasi orqali). */
export function ReminderDialog({ id, title, minutesLeft, answered, unanswered, flagged }: Props) {
  const t = useT();
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = `attempt-reminder:${id}`;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    let last = 0;
    try {
      last = Number(sessionStorage.getItem(key)) || 0;
    } catch {
      // saqlash yopiq (maxfiy rejim): eslatma baribir chiqadi
    }
    if (Date.now() - last > QUIET_MS) dialog.showModal();
  }, [key]);

  const dismiss = () => {
    try {
      sessionStorage.setItem(key, String(Date.now()));
    } catch {
      // e'tiborsiz
    }
    ref.current?.close();
  };

  const finish = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const r = await finalizeAction(id, false);
      if (!r.ok) throw new Error('finalize');
      router.replace(`/attempts/${id}/result`);
    } catch {
      setSubmitting(false);
      setError(t('exam.dialog.errSubmit'));
    }
  };

  return (
    <>
      <dialog
        ref={ref}
        aria-labelledby="reminder-title"
        onCancel={(e) => {
          e.preventDefault();
          dismiss();
        }}
        className="m-auto w-[min(92vw,460px)] rounded-3xl border-2 border-b-[6px] border-line-strong bg-white p-6 text-ink shadow-xl backdrop:bg-ink/40"
      >
        <h2 id="reminder-title" className="font-heading text-[26px] leading-8 font-semibold">
          {t('exam.reminder.title')}
        </h2>
        <p className="mt-3 text-[17px] leading-7 font-semibold text-muted">{t('exam.reminder.lead', { title, minutes: minutesLeft })}</p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            onClick={() => {
              dismiss();
              setConfirming(true);
            }}
          >
            {t('exam.reminder.finish')}
          </Button>
          <Button onClick={() => router.push(`/attempts/${id}`)}>{t('exam.reminder.resume')}</Button>
        </div>
      </dialog>

      <SubmitDialog
        open={confirming}
        answered={answered}
        unanswered={unanswered}
        flagged={flagged}
        submitting={submitting}
        error={error}
        onCancel={() => {
          setConfirming(false);
          ref.current?.showModal();
        }}
        onConfirm={finish}
      />
    </>
  );
}
