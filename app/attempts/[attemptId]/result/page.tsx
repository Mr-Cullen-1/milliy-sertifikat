import { notFound, redirect } from 'next/navigation';
import { type ReviewItem } from '@/components/exam/review-grid';
import { Rich } from '@/components/home/rich';
import { PageMain, card } from '@/components/panel/ui';
import { ResultView } from '@/components/panel/result-view';
import { Watermark } from '@/components/exam/watermark';
import { PageShell } from '@/components/page-shell';
import { mathFormatV1 } from '@/config/exam-format.math-v1';
import { nextLevelFor } from '@/lib/home/derive';
import { dateWithYear } from '@/lib/home/dates';
import { bold, pluralKey } from '@/lib/home/text';
import { describeAnswer, describeKey } from '@/lib/exam/answer-state';
import { parseItems } from '@/lib/exam/attempt-state';
import { resolveAttempt } from '@/lib/exam/attempt.server';
import { blockBreakdown } from '@/lib/exam/breakdown';
import { formatScore } from '@/lib/format';
import { blockCodeOf } from '@/lib/i18n/blocks';
import { getI18n } from '@/lib/i18n/server';
import { getParticipant } from '@/lib/participant.server';
import { createClient } from '@/lib/supabase/server';
import { Suspense } from 'react';
import { z } from 'zod';
import { PageSkeleton } from '@/components/page-skeleton';

async function ResultPageContent({ params, searchParams }: PageProps<'/attempts/[attemptId]/result'>) {
  const { attemptId } = await params;
  const autoReview = (await searchParams).review === '1';
  if (!/^[0-9a-f-]{36}$/i.test(attemptId)) notFound();

  const resolved = await resolveAttempt(attemptId);
  if (resolved.kind === 'missing') notFound();
  if (resolved.kind === 'running') redirect(`/attempts/${attemptId}`);

  const { t, lang } = await getI18n();

  if (resolved.kind === 'pending') {
    return (
      <PageShell active="exams">
        <PageMain>
          <div className={`${card} flex flex-col gap-2 p-6`}>
            <h1 className="text-[26px] font-[700] tracking-[-1px] text-[#1e1b39]">{t('result.pendingTitle')}</h1>
            <p className="text-[16px] font-[500] text-[#64617c]">{t('result.pendingLead')}</p>
          </div>
        </PageMain>
      </PageShell>
    );
  }

  const { state } = resolved;
  const { attempt } = state;
  const supabase = await createClient();
  const [exam, participant, savedRes] = await Promise.all([
    supabase.from('exams').select('title').eq('id', attempt.exam_id).maybeSingle(),
    getParticipant(),
    supabase.rpc('get_my_saved_ids'),
  ]);
  const savedIds = z.array(z.string()).catch([]).parse(savedRes.data ?? []);

  const items = parseItems(state.items);
  const answerOf = new Map(state.answers.map((a) => [a.question_id, a]));
  const rows = blockBreakdown(
    items.map((i) => ({ questionId: i.questionId, blockId: i.blockId })),
    state.answers.map((a) => ({
      questionId: a.question_id,
      isCorrect: a.is_correct,
      score: a.score,
      maxScore: a.max_score,
    })),
  );
  const correctTotal = rows.reduce((s, r) => s + r.correct, 0);
  const scaled = attempt.scaled_score ?? 0;
  const level = attempt.level;
  const blockLabel = (id: number) => {
    const code = blockCodeOf(id);
    return code ? t(`blocks.${code}`) : String(id);
  };
  const reviewItems: ReviewItem[] = items.map((item) => {
    const a = answerOf.get(item.questionId);
    const y2Ids = item.payload.type === 'y2' ? item.payload.data.items.map((i) => i.id) : [];
    const noAnswer = t('answers.none');
    const given = describeAnswer(item.type, a?.value, y2Ids, noAnswer);
    return {
      position: item.position,
      questionId: item.questionId,
      status: a?.is_correct ? 'ok' : given !== noAnswer ? 'wrong' : 'empty',
      block: blockLabel(item.blockId),
      scoreText: `${formatScore(a?.score ?? 0, lang)}/${formatScore(a?.max_score ?? 0, lang)}`,
      stemMd: item.stemMd,
      figure: item.payload.data.figure ?? null,
      given,
      partsText:
        a?.parts && item.type === 'o'
          ? `(a: ${a.parts.a ? t('result.partCorrect') : t('result.partWrong')}, b: ${a.parts.b ? t('result.partCorrect') : t('result.partWrong')})`
          : null,
      correct: describeKey(item.type, item.correctAnswer, y2Ids) || null,
      solutionMd: item.solutionMd || null,
      mistakeNoteMd: item.mistakeNoteMd || null,
    };
  });
  const dtmHref = `/dtm?score=${encodeURIComponent(String(scaled))}${level ? `&level=${encodeURIComponent(level)}` : ''}`;
  const { next, atTop } = nextLevelFor(
    scaled,
    mathFormatV1.scoring.levels.map((l) => ({ code: l.code, min: l.min })),
  );
  const points = (n: number) => t(`home.p${pluralKey(lang, n)}`, { n: formatScore(n, lang) });
  const levelNote = next ? (
    <Rich text={t('home.toLevel', { level: next.code, left: bold(points(next.left)) })} boldClassName="font-bold" />
  ) : atTop && level ? (
    t('home.atTop', { level })
  ) : null;

  return (
    <>
      {participant && <Watermark text={`${participant.fullName} · ${participant.phone?.slice(-4) ?? ''}`} />}
      <PageShell active="exams" fit>
        <ResultView
          t={t}
          lang={lang}
          title={exam.data?.title ?? t('exams.fallbackTitle')}
          dateText={attempt.submitted_at ? dateWithYear(attempt.submitted_at, lang) : ''}
          scaled={scaled}
          level={level}
          raw={attempt.raw_score ?? 0}
          maxRaw={attempt.max_raw ?? 0}
          correct={correctTotal}
          timedOut={attempt.submit_reason === 'timeout'}
          blocks={rows.map((r) => ({ id: r.blockId, label: blockLabel(r.blockId), correct: r.correct, total: r.total }))}
          levelNote={levelNote}
          dtmHref={dtmHref}
          reviewItems={reviewItems}
          savedIds={savedIds}
          autoReview={autoReview}
        />
      </PageShell>
    </>
  );
}

// Kontent URL ma'lumotiga (params/searchParams) bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function ResultPage(props: Parameters<typeof ResultPageContent>[0]) {
  return (
    <Suspense fallback={<PageSkeleton active="exams" />}>
      <ResultPageContent {...props} />
    </Suspense>
  );
}
