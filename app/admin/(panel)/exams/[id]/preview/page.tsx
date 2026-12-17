import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { InfoBar, LinkBtn, PageHeader, SegTabs } from '@/components/admin/ui';
import { PreviewShell, type PreviewSlide } from '@/components/admin/preview-shell';
import { QuestionView } from '@/components/exam/question-view';
import { BlockSkeleton } from '@/components/page-skeleton';
import { first, uuidLike } from '@/lib/admin/format';
import { blockLabel, SECTION_SHORT } from '@/lib/admin/labels';
import { describeKey, localize, type QuestionRow } from '@/lib/admin/question';
import { LANGS, type Lang } from '@/lib/i18n/config';
import { createClient } from '@/lib/supabase/server';

async function AdminExamPreviewContent({ params, searchParams }: PageProps<'/admin/exams/[id]/preview'>) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!uuidLike(id)) notFound();
  const lang: Lang = LANGS.find((l) => l === sp.lang) ?? 'uz';

  const supabase = await createClient();
  const [exam, items] = await Promise.all([
    supabase.from('exams').select('id, title, code, status').eq('id', id).maybeSingle(),
    supabase
      .from('exam_items')
      .select('position, section, question_id, questions(id, external_id, type, block_id, difficulty, stem_md, payload, solution_md, mistake_note_md, i18n, question_keys(key_json))')
      .eq('exam_id', id)
      .order('position'),
  ]);
  if (exam.error) throw new Error(`exams: ${exam.error.message}`);
  if (items.error) throw new Error(`exam_items: ${items.error.message}`);
  if (!exam.data) notFound();
  const e = exam.data;
  const name = e.code ? `Variant ${e.code}` : e.title;

  const slides: PreviewSlide[] = (items.data ?? []).flatMap((it) => {
    const q = first(it.questions);
    if (!q) return [];
    const view = localize(q as unknown as QuestionRow, lang);
    return [
      {
        position: it.position,
        caption: `${blockLabel(q.block_id)} · ${SECTION_SHORT[it.section]} · ${q.difficulty}`,
        externalId: q.external_id,
        questionHref: `/admin/questions/${q.id}`,
        keyText: describeKey(it.section, first(q.question_keys)?.key_json),
        translated: view.translated,
        body: view.payload ? (
          <QuestionView item={{ position: it.position, questionId: q.id, blockName: blockLabel(q.block_id), stemMd: view.stem, payload: view.payload }} value={undefined} onChange={() => {}} />
        ) : (
          <InfoBar tone="danger" title="Payload yaroqsiz">
            {view.payloadError}
          </InfoBar>
        ),
      },
    ];
  });

  return (
    <>
      <PageHeader
        title={`${name} · O'quvchi ko'rinishi`}
        description="Har topshiriq o'quvchi ko'radigan holatda. Nashrdan oldin hammasini ketma-ket ko'rib chiqing: formulalar, chizmalar, tarjimalar."
        crumbs={[{ label: 'Imtihonlar', href: '/admin/exams' }, { label: name, href: `/admin/exams/${id}` }, { label: "O'quvchi ko'rinishi" }]}
      >
        <SegTabs label="Til" items={LANGS.map((l) => ({ label: l.toUpperCase(), href: `/admin/exams/${id}/preview${l === 'uz' ? '' : `?lang=${l}`}`, active: l === lang }))} />
        <LinkBtn href={`/admin/exams/${id}`}>Ko&apos;rikni yopish</LinkBtn>
      </PageHeader>
      <PreviewShell slides={slides} />
    </>
  );
}

// Kontent URL ma'lumotiga (params/searchParams) bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function AdminExamPreviewPage(props: Parameters<typeof AdminExamPreviewContent>[0]) {
  return (
    <Suspense fallback={<BlockSkeleton />}>
      <AdminExamPreviewContent {...props} />
    </Suspense>
  );
}
