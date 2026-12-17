import { ConfirmAction } from '@/components/admin/confirm';
import { setExamStatusAction } from '../../actions';

type Status = 'draft' | 'published' | 'archived';

const COPY = {
  publish: {
    label: 'Ochish (nashr)',
    title: 'Variantni nashr etasizmi?',
    description: (
      <>
        Tizim avval tekshiradi: 45 topshiriq, bo&apos;limlar bo&apos;yicha sonlar (2/11/8/3/4/14/3), kalitlar, arxivlangan savol yo&apos;qligi. Nashrdan keyin <b>savollar o&apos;zgarmas</b> bo&apos;ladi va talabalar variantni ko&apos;radi.
      </>
    ),
    confirm: 'Nashr etish',
    variant: 'primary',
    danger: false,
  },
  archive: {
    label: 'Yopish (arxiv)',
    title: 'Variantni arxivlaysizmi?',
    description: <>Talabalar yangi urinish boshlay olmaydi. Mavjud natijalar va jarayondagi urinishlar saqlanadi. Keyin «Qayta ochish» mumkin.</>,
    confirm: 'Arxivlash',
    variant: 'secondary',
    danger: true,
  },
  unarchive: {
    label: 'Qayta ochish',
    title: 'Variantni qayta ochasizmi?',
    description: <>Variant yana talabalarga ko&apos;rinadi va yangi urinish boshlash mumkin bo&apos;ladi.</>,
    confirm: 'Qayta ochish',
    variant: 'secondary',
    danger: false,
  },
} as const;

/** Variant holatini o'zgartirish tugmasi (faqat admin). Tasdiqlash oynasi oqibatini tushuntiradi. */
export function ExamActions({ examId, status, size = 'sm' }: { examId: string; status: Status; size?: 'sm' | 'md' }) {
  const to = status === 'draft' ? 'publish' : status === 'published' ? 'archive' : 'unarchive';
  const c = COPY[to];
  return (
    <ConfirmAction
      action={setExamStatusAction}
      fields={{ examId, to }}
      label={c.label}
      title={c.title}
      description={c.description}
      confirmLabel={c.confirm}
      variant={c.variant}
      danger={c.danger}
      size={size}
    />
  );
}
