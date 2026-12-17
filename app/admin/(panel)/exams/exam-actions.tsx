import { ConfirmAction } from '@/components/admin/confirm';
import { ICONS } from '@/components/admin/icons';
import type { Readiness } from '@/lib/admin/readiness';
import { READY } from '@/lib/admin/readiness';
import { setExamStatusAction } from '../../actions';

type Status = 'draft' | 'published' | 'archived';

function Check({ ok, label, value }: { ok: boolean; label: string; value: string }) {
  return (
    <li className="flex items-center justify-between gap-3 border-b border-line py-2.5 text-[14.5px] last:border-b-0">
      <span className="font-medium text-muted">{label}</span>
      <span className={`inline-flex items-center gap-1.5 font-bold ${ok ? 'text-success-ink' : 'text-danger'}`}>
        {ok ? <ICONS.check width={16} height={16} /> : <ICONS.close width={16} height={16} />}
        {value}
      </span>
    </li>
  );
}

/** Nashr oynasi: tayyorlik tekshiruvi (maket 15). Server baribir o'zi tekshiradi; bu yerda sabab oldindan ko'rinadi. */
function PublishChecks({ r }: { r: Readiness }) {
  return (
    <div className="flex flex-col gap-3">
      <ul className="rounded-xl border border-line px-4">
        <Check ok={r.items === READY.items} label="Tuzilishi" value={`${r.items} / ${READY.items} ta topshiriq`} />
        <Check ok={r.blocks === READY.blocks} label="Bo'limlar" value={`${r.blocks} / ${READY.blocks} ta bo'lim`} />
        <Check ok={r.keys === READY.items} label="Javob kalitlari" value={`${r.keys} / ${READY.items} ta kalit`} />
      </ul>
      <p className="flex items-start gap-2.5 rounded-xl bg-[#fff0dc] px-3.5 py-3 text-[13.5px] leading-5 font-medium text-[#8a4b00]">
        <ICONS.info width={18} height={18} className="mt-0.5 shrink-0 text-[#c26a00]" />
        Nashrdan keyin savollarni tahrirlab bo&apos;lmaydi. Tuzatish kerak bo&apos;lsa, variantni arxivlab, yangi kod bilan yuklang.
      </p>
    </div>
  );
}

/** Variant holatini o'zgartirish tugmasi (faqat admin). Tasdiqlash oynasi oqibatini tushuntiradi. */
export function ExamActions({ examId, code, status, readiness, size = 'sm' }: { examId: string; code?: string | null; status: Status; readiness?: Readiness; size?: 'sm' | 'md' }) {
  const name = code ? `${code} variantini` : 'Variantni';
  const to = status === 'draft' ? 'publish' : status === 'published' ? 'archive' : 'unarchive';
  if (to === 'publish') {
    const ok = !readiness || (readiness.items === READY.items && readiness.blocks === READY.blocks && readiness.keys === READY.items);
    return (
      <ConfirmAction
        action={setExamStatusAction}
        fields={{ examId, to }}
        label="Nashr qilish"
        title={`${name} nashr qilasizmi?`}
        description="O'quvchilar variantni ko'rishi va imtihon boshlashi mumkin bo'ladi."
        confirmLabel={`${code ?? 'Variantni'} nashr qilish`}
        variant="primary"
        size={size}
        confirmDisabled={!ok}
      >
        {readiness ? <PublishChecks r={readiness} /> : null}
      </ConfirmAction>
    );
  }
  if (to === 'archive') {
    return (
      <ConfirmAction
        action={setExamStatusAction}
        fields={{ examId, to }}
        label="Yopish (arxiv)"
        title={`${name} arxivlaysizmi?`}
        description="Talabalar yangi urinish boshlay olmaydi. Mavjud natijalar va jarayondagi urinishlar saqlanadi. Keyin «Qayta ochish» mumkin."
        confirmLabel="Arxivlash"
        variant="secondary"
        danger
        size={size}
      />
    );
  }
  return (
    <ConfirmAction
      action={setExamStatusAction}
      fields={{ examId, to }}
      label="Qayta ochish"
      title={`${name} qayta ochasizmi?`}
      description="Variant yana talabalarga ko'rinadi va yangi urinish boshlash mumkin bo'ladi."
      confirmLabel="Qayta ochish"
      variant="secondary"
      size={size}
    />
  );
}
