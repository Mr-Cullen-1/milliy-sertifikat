import { resolveReportsAction } from '@/app/admin/actions';
import { ConfirmAction } from './confirm';
import { fieldClass } from './ui';

/** "Nashr etilgan savol o'zgarmaydi" eslatmasi: xabar tasdiqlansa nima qilinadi (xabarlar sahifasi va savol sahifasida bir xil). */
export const REPORT_POLICY = (
  <>
    Nashr etilgan savol o&apos;zgarmaydi. Xabar tasdiqlansa: variantni <b>arxivlang</b> (Imtihonlar) va to&apos;g&apos;rilangan variantni <b>yangi kod</b> bilan yuklang; mashq savolini esa arxivlab, to&apos;g&apos;rilangan nusxasini yangi
    <code> external_id</code> bilan yuklang. So&apos;ng xabarni «Hal qilindi» deb belgilang.
  </>
);

function Note({ required }: { required: boolean }) {
  return (
    <label className="flex flex-col gap-1 text-[13px] font-bold text-muted">
      {required ? 'Nima qilindi? (majburiy)' : 'Sabab (ixtiyoriy)'}
      <textarea name="note" rows={3} maxLength={500} placeholder={required ? 'Masalan: kalit tuzatildi, variant D arxivlanib D2 yuklandi' : 'Masalan: kalit to‘g‘ri, talaba adashgan'} className={`${fieldClass} h-auto py-2 normal-case`} />
    </label>
  );
}

/** Savolning ochiq xabarlarini yopish tugmalari (hal qilindi / rad etish). */
export function ReportActions({ questionId }: { questionId: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      <ConfirmAction
        action={resolveReportsAction}
        fields={{ questionId, to: 'resolved' }}
        label="Hal qilindi"
        title="Xabarlarni hal qilingan deb belgilaysizmi?"
        description="Shu savol bo'yicha hamma ochiq xabar yopiladi."
        confirmLabel="Hal qilindi"
        variant="primary"
      >
        <Note required />
      </ConfirmAction>
      <ConfirmAction
        action={resolveReportsAction}
        fields={{ questionId, to: 'rejected' }}
        label="Rad etish"
        title="Xabarlarni rad etasizmi?"
        description="Savolda xato yo'q deb topildi. Xabarlar yopiladi."
        confirmLabel="Rad etish"
        variant="secondary"
      >
        <Note required={false} />
      </ConfirmAction>
    </div>
  );
}
