'use client';

import { useRef, useState } from 'react';
import { reportQuestionAction } from '@/app/reports/actions';
import { useT } from '@/components/i18n/provider';
import { Button } from '@/components/ui/button';
import { Flag } from '@/components/ui/icons';

const REASONS = ['wrong_key', 'wrong_text', 'wrong_translation', 'figure', 'other'] as const;
type Reason = (typeof REASONS)[number];
type Status = 'idle' | 'sending' | 'done' | 'limit' | 'unavailable' | 'auth' | 'error';

/**
 * «Savolda xato bor» tugmasi va oynasi. Savol almashganda (questionId o'zgarsa) holat tozalanadi:
 * tashqarida `key={questionId}` bilan ishlating.
 */
export function ReportButton({ questionId, context }: { questionId: string; context: 'attempt' | 'practice' | 'mistakes' }) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<Reason>('wrong_key');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const sent = status === 'done';

  async function send() {
    setStatus('sending');
    try {
      const r = await reportQuestionAction({ questionId, reason, note: note.trim() || undefined, context });
      setStatus(r.ok ? 'done' : r.code === 'invalid' ? 'error' : r.code);
    } catch {
      setStatus('error');
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        aria-label={t('report.button')}
        title={t('report.button')}
        className={
          'flex size-11 shrink-0 items-center justify-center rounded-xl border-2 border-b-4 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ' +
          (sent ? 'border-accent bg-accent-soft text-accent' : 'border-line-strong bg-white text-muted hover:bg-surface hover:text-ink')
        }
      >
        <Flag width={22} height={22} />
      </button>
      <dialog
        ref={ref}
        aria-labelledby={`report-title-${questionId}`}
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close();
        }}
        className="m-auto w-[min(92vw,460px)] rounded-3xl border-2 border-line-strong bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/40"
      >
        <div className="flex flex-col gap-4 p-5">
          <h2 id={`report-title-${questionId}`} className="text-[20px] font-extrabold">
            {t('report.title')}
          </h2>
          {sent ? (
            <p role="status" className="text-[16px] font-bold text-success-ink">
              {t('report.thanks')}
            </p>
          ) : (
            <>
              <fieldset className="flex flex-col gap-2">
                <legend className="sr-only">{t('report.title')}</legend>
                {REASONS.map((r) => (
                  <label key={r} className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-line px-3 py-2.5 text-[16px] font-bold has-[:checked]:border-accent has-[:checked]:bg-accent-soft">
                    <input type="radio" name={`reason-${questionId}`} checked={reason === r} onChange={() => setReason(r)} className="size-4 accent-[var(--color-accent)]" />
                    {t(`report.reason.${r}`)}
                  </label>
                ))}
              </fieldset>
              <label className="flex flex-col gap-1.5 text-[14px] font-bold text-muted">
                {t('report.note')}
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={500}
                  rows={3}
                  className="rounded-xl border-2 border-line-strong p-2.5 text-[16px] font-semibold text-ink focus-visible:outline-2 focus-visible:outline-accent"
                />
              </label>
              {status !== 'idle' && status !== 'sending' && (
                <p role="alert" className="text-[14px] font-bold text-danger">
                  {t(`report.err.${status}`)}
                </p>
              )}
            </>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => ref.current?.close()}>
              {sent ? t('common.close') : t('common.cancel')}
            </Button>
            {!sent && (
              <Button variant="accent" size="sm" onClick={() => void send()} disabled={status === 'sending'}>
                {t('report.send')}
              </Button>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
