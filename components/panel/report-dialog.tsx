'use client';

import { useId, useRef, useState } from 'react';
import { reportQuestionAction } from '@/app/reports/actions';
import { useT } from '@/components/i18n/provider';
import { Markdown } from '@/components/math/markdown';
import { FlagIcon, XIcon } from '@/components/panel/icons';
import { btnOutline, btnPrimary, focusRing } from '@/components/panel/ui';

const REASONS = ['wrong_key', 'wrong_text', 'wrong_translation', 'figure', 'other'] as const;
type Reason = (typeof REASONS)[number];
type Status = 'idle' | 'sending' | 'done' | 'limit' | 'unavailable' | 'auth' | 'error';

/**
 * «Xato haqida xabar berish»: havola-tugma va oyna (savol matni, 5 sabab, izoh, yuborish/bekor qilish).
 * Mavjud server amali bilan ishlaydi. Yopilganda fokus shu tugmaga qaytadi (<dialog>), Escape yopadi.
 * Savol almashganda holat tozalanishi uchun tashqarida `key={questionId}` bering.
 */
export function ReportDialog({ questionId, context, where, stemMd }: { questionId: string; context: 'attempt' | 'practice' | 'mistakes'; where: string; stemMd: string }) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  const uid = useId();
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
      <button type="button" onClick={() => ref.current?.showModal()} className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-[15px] font-[500] text-[#52496d] hover:text-[#1e1b39] ${focusRing}`}>
        <FlagIcon size={18} />
        {t('mistakes.reportLink')}
      </button>
      <dialog
        ref={ref}
        aria-labelledby={`${uid}-title`}
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close();
        }}
        className="m-auto w-[min(94vw,640px)] max-h-[94dvh] overflow-y-auto rounded-[28px] border-0 bg-white p-0 text-[#1e1b39] shadow-[0_30px_80px_-20px_#1e1b3977] backdrop:bg-[#1e1b39]/45 backdrop:backdrop-blur-sm"
      >
        <div className="flex flex-col gap-5 p-[clamp(18px,3vw,36px)]">
          <div className="flex items-center justify-between gap-3">
            <h2 id={`${uid}-title`} className="flex items-center gap-3 text-[clamp(20px,2.6vw,26px)] font-[700] tracking-[-.8px]">
              <span aria-hidden className="flex size-11 items-center justify-center rounded-[13px] bg-[#f0ebff] text-[#5a36cb]">
                <FlagIcon size={22} />
              </span>
              {t('report.dialogTitle')}
            </h2>
            <button type="button" onClick={() => ref.current?.close()} aria-label={t('report.closeLabel')} className={`flex size-11 items-center justify-center rounded-full bg-[#f1f0f7] text-[#52496d] hover:bg-[#e8e6f2] ${focusRing}`}>
              <XIcon size={18} />
            </button>
          </div>

          <div className="rounded-2xl border border-[#e7e7f0] bg-[#fbfaff] px-5 py-4">
            <p className="text-[14.5px] font-[480] text-[#64617c]">{where}</p>
            <Markdown className="mt-1.5 text-[16.5px] font-[560] text-[#1e1b39]">{stemMd}</Markdown>
          </div>

          {sent ? (
            <p role="status" className="rounded-2xl bg-[#e8f8f1] px-5 py-4 text-[16px] font-[600] text-[#137b5d]">
              {t('report.thanks')}
            </p>
          ) : (
            <>
              <fieldset className="flex flex-col gap-3">
                <legend className="mb-3 text-[17px] font-[650]">{t('report.pickType')}</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {REASONS.map((r) => (
                    <label
                      key={r}
                      className="flex min-h-[52px] cursor-pointer items-center gap-3 rounded-2xl border border-[#e1e0ec] px-4 py-3 text-[16px] font-[600] has-[:checked]:border-[#6041ce] has-[:checked]:bg-[#f3efff] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#6041ce]"
                    >
                      <input type="radio" name={`${uid}-reason`} checked={reason === r} onChange={() => setReason(r)} className="size-[18px] shrink-0 accent-[#6041ce]" />
                      {t(`report.reason.${r}`)}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="flex flex-col gap-2">
                <span className="flex items-baseline justify-between text-[17px] font-[650]">
                  {t('report.noteLabel')}
                  <span className="text-[14.5px] font-[480] text-[#64617c]">{t('report.optional')}</span>
                </span>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={500}
                  rows={3}
                  placeholder={t('report.notePlaceholder')}
                  className="rounded-2xl border border-[#e1e0ec] p-4 text-[16px] font-[500] text-[#1e1b39] placeholder:text-[#8a88a0] focus-visible:outline-2 focus-visible:outline-[#6041ce]"
                />
              </label>
              {status !== 'idle' && status !== 'sending' && (
                <p role="alert" className="text-[14.5px] font-[600] text-[#b8402b]">
                  {t(`report.err.${status}`)}
                </p>
              )}
            </>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="button" onClick={() => ref.current?.close()} className={btnOutline('min-h-12 px-6')}>
              {sent ? t('common.close') : t('common.cancel')}
            </button>
            {!sent && (
              <button type="button" onClick={() => void send()} disabled={status === 'sending'} className={btnPrimary('min-h-12 px-6')}>
                {t('report.submit')}
              </button>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
