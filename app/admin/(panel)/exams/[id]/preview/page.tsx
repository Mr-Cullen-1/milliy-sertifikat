import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Badge, Card, Notice, PageHeader } from '@/components/admin/ui';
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

  return (
    <>
      <PageHeader
        title={`Talaba ko'rinishi: ${e.code ? `${e.code} · ` : ''}${e.title}`}
        description="Har topshiriq talaba ko'radigan holatda; ostida kalit. Nashrdan oldin hammasini ketma-ket ko'rib chiqing: formulalar, chizmalar, tarjimalar."
        crumbs={[{ label: 'Imtihonlar', href: '/admin/exams' }, { label: e.code ?? e.title, href: `/admin/exams/${id}` }, { label: "Talaba ko'rinishi" }]}
      >
        <div className="flex gap-1.5" aria-label="Til">
          {LANGS.map((l) => (
            <Link
              key={l}
              href={`/admin/exams/${id}/preview?lang=${l}`}
              aria-current={l === lang ? 'true' : undefined}
              className={'rounded-lg border px-3 py-1 text-[13px] font-bold ' + (l === lang ? 'border-accent bg-accent-soft text-accent' : 'border-line-strong bg-white text-muted hover:text-ink')}
            >
              {l.toUpperCase()}
            </Link>
          ))}
        </div>
      </PageHeader>

      {lang !== 'uz' && <Notice tone="info">Tarjimasi yo&apos;q savollar o&apos;zbekcha ko&apos;rsatiladi (talaba ham shunday ko&apos;radi).</Notice>}

      {(items.data ?? []).map((it) => {
        const q = first(it.questions);
        if (!q) return null;
        const view = localize(q as unknown as QuestionRow, lang);
        const key = first(q.question_keys)?.key_json;
        return (
          <Card key={it.position}>
            <div className="flex flex-wrap items-center gap-2 text-[13px] font-bold text-muted">
              <span className="rounded-md bg-ink px-2 py-0.5 text-white">{it.position}</span>
              <span>{SECTION_SHORT[it.section]}</span>
              <span>· {blockLabel(q.block_id)}</span>
              <span>· {q.difficulty}</span>
              {!view.translated && <Badge tone="orange">tarjima yo&apos;q</Badge>}
              <Link href={`/admin/questions/${q.id}`} className="ml-auto font-bold text-accent hover:underline">
                {q.external_id ?? q.id.slice(0, 8)} →
              </Link>
            </div>
            {view.payload ? (
              <QuestionView item={{ position: it.position, questionId: q.id, blockName: blockLabel(q.block_id), stemMd: view.stem, payload: view.payload }} value={undefined} onChange={() => {}} />
            ) : (
              <Notice tone="danger">Payload yaroqsiz: {view.payloadError}</Notice>
            )}
            <p className="rounded-lg bg-success-soft px-3 py-2 text-[14px] font-bold text-success-ink">
              To&apos;g&apos;ri javob: <span className="font-black">{describeKey(it.section, key)}</span>
            </p>
          </Card>
        );
      })}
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
