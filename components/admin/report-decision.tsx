'use client';

import { useRouter } from 'next/navigation';
import { useActionState, useState } from 'react';
import { resolveReportsAction, type ActionState } from '@/app/admin/actions';
import { useActionToast } from './toast';
import { btn, fieldClass } from './ui';
import { ICONS } from './icons';

const DECISIONS = {
  resolved: { label: 'Xatoni tasdiqlash va yopish', note: 'Nima qilindi? (majburiy)', placeholder: 'Masalan: kalit xato edi, variant arxivlandi, yangi kod bilan yuklandi' },
  rejected: { label: "Xato yo'q: xabarni rad etish", note: 'Sabab (ixtiyoriy)', placeholder: "Masalan: kalit to'g'ri, o'quvchi adashgan" },
} as const;

/** «Qaror» kartasi (maket 21): qaror turi, ichki izoh, ixtiyoriy tuzatilgan nusxa kodi. Shu savolning hamma ochiq xabari yopiladi. */
export function ReportDecision({ questionId, published }: { questionId: string; published: boolean }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(resolveReportsAction, {});
  const [to, setTo] = useState<keyof typeof DECISIONS>('resolved');
  const router = useRouter();
  const [seen, setSeen] = useState(state);
  useActionToast(state);
  if (state !== seen) {
    setSeen(state);
    if (state.ok) queueMicrotask(() => router.refresh());
  }
  const d = DECISIONS[to];
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="questionId" value={questionId} />
      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-muted">
        Qaror turi
        <select name="to" value={to} onChange={(e) => setTo(e.target.value as keyof typeof DECISIONS)} className={`${fieldClass} h-11 normal-case`}>
          {Object.entries(DECISIONS).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-muted">
        Ichki izoh
        <textarea name="note" rows={4} maxLength={500} required={to === 'resolved'} placeholder={d.placeholder} aria-label={d.note} className={`${fieldClass} h-auto py-2.5 normal-case`} />
      </label>
      {to === 'resolved' && (
        <label className="flex flex-col gap-1.5 text-[13px] font-bold text-muted">
          Tuzatilgan nusxa kodi (ixtiyoriy)
          <input name="fix" maxLength={60} placeholder="Masalan: Variant D2 yoki gen-D2-06" className={`${fieldClass} h-11 normal-case`} />
          <span className="text-[12.5px] font-medium">Qaror tarixida tuzatilgan nusxaga havola sifatida saqlanadi.</span>
        </label>
      )}
      {state.ok === false && state.message && (
        <p role="alert" className="rounded-lg bg-danger/5 px-3 py-2 text-[13px] font-semibold text-danger">
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending} className={btn('primary', 'md', 'w-full')}>
        <ICONS.check width={16} height={16} /> {pending ? 'Saqlanmoqda…' : 'Qarorni tasdiqlash'}
      </button>
      {published && (
        <p className="flex items-start gap-2.5 rounded-xl bg-[#fff0dc] px-3.5 py-3 text-[13.5px] leading-5 font-medium text-[#8a4b00]">
          <ICONS.info width={18} height={18} className="mt-0.5 shrink-0 text-[#c26a00]" />
          Savol nashr qilingan: xabarni yopish javob kalitini o&apos;zgartirmaydi. Tuzatilgan variantni yangi kod bilan yuklang.
        </p>
      )}
    </form>
  );
}
