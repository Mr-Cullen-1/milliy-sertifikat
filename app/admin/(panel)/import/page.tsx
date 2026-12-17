import { ICONS } from '@/components/admin/icons';
import { PageHeader } from '@/components/admin/ui';
import { ImportForm } from './import-form';

const FIELDS: [string, string][] = [
  ['type', '"y1" (yopiq A–D), "y2" (moslashtirish), "o" (ochiq a/b)'],
  ['block', '"sonlar" | "algebra" | "tenglama" | "funksiyalar" | "analiz" | "geometriya" | "toplam"'],
  ['topic', "asosiy mavzu raqami (docs/mavzular.md); blokka tegishli bo'lishi shart"],
  ['difficulty', '"L1" | "L2" | "L3" (Y-1: L1/L2 → 1,3 ball, L3 → 2,2 ball; weight bilan o\'zgartirish mumkin)'],
  ['pool', '"exam" (standart: mock savoli) | "practice" (mashq zaxirasi; mockka kirmaydi, darrov nashr etiladi; docs/import-practice-format.md)'],
  ['stem_md', 'savol matni: Markdown + KaTeX ($...$, $$...$$)'],
  ['payload', 'y1: {options:{A,B,C,D}} · y2: {options:{A..F}, items:[{id,text_md}]} · o: {parts:{a?:{prompt_md,hint?}, b?:{...}}} · ixtiyoriy figure:{svg,alt}'],
  ['key', 'y1: {correct:"B"} · y2: {pairs:{"1":"C",...}} (hamma band) · o: {a:["3/4","0.75"], b:["-2"]} (qabul qilinadigan shakllar)'],
  ['solution_md, mistake_note_md', 'yechim va tipik xato izohi (ixtiyoriy, tavsiya etiladi). Tipik xato matnini "Tipik xato:" so\'zisiz yozing: panel o\'zi yorliq qo\'shadi'],
  ['external_id', 'takrorlanmas ID (ixtiyoriy): qayta yuklashda dublikat yaratilmaydi, bazada borlari o\'tkazib yuboriladi'],
  ['i18n', '{ru?, kaa?, en?}: har birida {stem_md, payload, solution_md?, mistake_note_md?}; payload tuzilishi asosiy matnnikiday bo\'lishi shart'],
];

export default function AdminImportPage() {
  return (
    <>
      <PageHeader
        title="JSON import"
        description={
          <>
            Fayl: <b>savollar massivi</b> (faqat bankka) yoki <code className="rounded bg-white px-1">{'{ "exam": {...}, "questions": [45 ta] }'}</code> (variant qoralamasi). Avval tekshiriladi, keyin tasdiqlaysiz: hammasi yoki hech narsa.
          </>
        }
        crumbs={[{ label: 'JSON import' }]}
      >
        <a href="/admin/import/sample" download="namuna.json" className="inline-flex h-10 items-center gap-2 rounded-xl border border-line-strong bg-white px-3.5 text-[14px] font-bold text-ink hover:bg-surface">
          <ICONS.download width={16} height={16} /> JSON namunasi
        </a>
      </PageHeader>
      <ImportForm fields={FIELDS} />
    </>
  );
}
