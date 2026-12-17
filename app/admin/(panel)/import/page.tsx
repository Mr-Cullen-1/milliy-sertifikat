import Link from 'next/link';
import { Card, linkClass, PageHeader } from '@/components/admin/ui';
import { ImportForm } from './import-form';

const FIELDS: [string, string][] = [
  ['type', '"y1" (yopiq A–D), "y2" (moslashtirish), "o" (ochiq a/b)'],
  ['block', '"sonlar" | "algebra" | "tenglama" | "funksiyalar" | "analiz" | "geometriya" | "toplam"'],
  ['topic', "asosiy mavzu raqami 1–121 (docs/mavzular.md); blokka tegishli bo'lishi shart"],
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
        title="Savollarni JSON orqali yuklash"
        description={
          <>
            Fayl ikki shaklda bo&apos;lishi mumkin: <b>savollar massivi</b> (faqat bankka) yoki <code className="rounded bg-white px-1">{'{ "exam": {...}, "questions": [45 ta] }'}</code> (savollar va mock qoralamasi: 1–32 Y-1, 33–35 Y-2,
            36–45 O, bo&apos;limlar rasmiy blueprintga mos). Avval <b>Tekshirish</b>: xatolar savol raqami va maydon yo&apos;li bilan ko&apos;rsatiladi, nechta savol yangi va nechtasi bazada borligi aytiladi. Yuklash hammasi yoki hech narsa.
            Mock yaratilgach <Link href="/admin/exams" className={linkClass}>Imtihonlar</Link> bo&apos;limida ochiladi (faqat admin).
          </>
        }
      />
      <Card>
        <ImportForm />
      </Card>
      <Card title="Maydonlar" actions={<a href="/admin/import/sample" download="namuna.json" className={`${linkClass} text-[13px]`}>Namunaviy JSON ni yuklab olish</a>}>
        <dl className="grid gap-x-4 gap-y-2 text-[14px] sm:grid-cols-[220px_1fr]">
          {FIELDS.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="font-mono font-bold text-brand-ink">{k}</dt>
              <dd className="font-medium text-ink">{v}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </>
  );
}
