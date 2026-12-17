import { ConfirmAction } from '@/components/admin/confirm';
import { setQuestionStatusAction } from '../../../actions';

type Status = 'draft' | 'review' | 'published' | 'archived';

/** Savol holatini o'zgartirish tugmalari. Muharrir: qoralama ↔ ko'rib chiqilmoqda; arxivlash/tiklash faqat admin. */
export function QuestionActions({ questionId, status, role }: { questionId: string; status: Status; role: 'admin' | 'editor' }) {
  const act = (to: Status, label: string, title: string, description: string, danger = false) => (
    <ConfirmAction key={to} action={setQuestionStatusAction} fields={{ questionId, to }} label={label} title={title} description={description} confirmLabel={label} danger={danger} size="md" />
  );
  const out = [];
  if (status === 'draft') out.push(act('review', "Ko'rib chiqishga yuborish", "Ko'rib chiqishga yuborasizmi?", "Savol «Ko'rib chiqilmoqda» holatiga o'tadi (mutaxassis tekshiruvi uchun)."));
  if (status === 'review') out.push(act('draft', 'Qoralamaga qaytarish', 'Qoralamaga qaytarasizmi?', 'Savol qayta tahrirlash uchun qoralama holatiga o‘tadi.'));
  if (role === 'admin') {
    if (status !== 'archived') {
      out.push(
        act(
          'archived',
          'Arxivlash',
          'Savolni arxivlaysizmi?',
          status === 'published'
            ? "Arxivlangan savol mashqqa tushmaydi va yangi variantga qo'shilmaydi. Ochiq variantda ishlatilgan savolni arxivlab bo'lmaydi: avval variantni arxivlang."
            : 'Savol arxivga o‘tadi va hech qayerda ishlatilmaydi.',
          true,
        ),
      );
    } else {
      out.push(act('published', 'Tiklash', 'Savolni tiklaysizmi?', 'Savol yana «Nashr etilgan» bo‘ladi (kaliti bo‘lishi shart).'));
    }
  }
  if (out.length === 0) return null;
  return <>{out}</>;
}
