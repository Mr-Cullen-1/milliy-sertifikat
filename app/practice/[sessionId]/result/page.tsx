import { notFound, redirect } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { type ReviewItem } from '@/components/exam/review-grid';
import { PracticeResultView } from '@/components/panel/practice-result-view';
import { PageShell } from '@/components/page-shell';
import { PageSkeleton } from '@/components/page-skeleton';
import { BLOCK_CODES } from '@/config/topics';
import { elementLabelKey } from '@/lib/practice/config';
import { isAnswered } from '@/lib/exam/answer-state';
import { getI18n } from '@/lib/i18n/server';
import { requireParticipant } from '@/lib/participant.server';
import { practiceStateSchema } from '@/lib/practice/state';
import { answerValueOf, describeAnswer, describeKey, parseItems, y2IdsOf } from '@/lib/practice/view';
import { createClient } from '@/lib/supabase/server';

async function PracticeResult({ params }: PageProps<'/practice/[sessionId]/result'>) {
  const { sessionId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(sessionId)) notFound();
  const [{ t, lang }] = await Promise.all([getI18n(), requireParticipant(`/practice/${sessionId}/result`)]);

  const supabase = await createClient();
  const [res, savedRes] = await Promise.all([
    supabase.rpc('get_practice_state', { p_session: sessionId, p_lang: lang }),
    supabase.rpc('get_my_saved_ids'),
  ]);
  if (res.error || res.data === null) notFound();
  const state = practiceStateSchema.parse(res.data);
  if (state.session.status !== 'submitted') redirect(`/practice/${sessionId}`);

  const savedIds = z.array(z.string()).catch([]).parse(savedRes.data ?? []);
  const items = parseItems(state.items);
  const answerOf = new Map(state.answers.map((a) => [a.question_id, a]));
  const blockName = state.session.element_code
    ? `${state.session.element_code} ${t(elementLabelKey(state.session.element_code))}`
    : t(`blocks.${BLOCK_CODES[state.session.block_id - 1] ?? 'sonlar'}`);

  const correct = state.session.correct_count ?? 0;
  const total = state.session.question_count;
  const noAnswer = t('answers.none');

  const reviewItems: ReviewItem[] = items.map((it) => {
    const a = answerOf.get(it.question_id);
    const value = answerValueOf(it.type, a);
    const y2Ids = y2IdsOf(it.parsed);
    return {
      position: it.position,
      questionId: it.question_id,
      status: a?.is_correct ? 'ok' : isAnswered(it.type, value) ? 'wrong' : 'empty',
      block: blockName,
      scoreText: '',
      stemMd: it.stem_md,
      figure: it.parsed.data.figure ?? null,
      given: describeAnswer(it.type, value, y2Ids, noAnswer),
      partsText:
        a?.parts && it.type === 'o' ? `(a: ${a.parts.a ? t('result.partCorrect') : t('result.partWrong')}, b: ${a.parts.b ? t('result.partCorrect') : t('result.partWrong')})` : null,
      correct: describeKey(it.type, a?.correct_answer, y2Ids) || null,
      solutionMd: a?.solution_md || null,
      mistakeNoteMd: a?.mistake_note_md || null,
    };
  });

  const wrong = reviewItems.filter((i) => i.status === 'wrong').length;
  const empty = reviewItems.filter((i) => i.status === 'empty').length;
  const subtitle = [blockName, { practice: t('practice.modePractice'), timed: t('practice.modeTimed'), exam: t('practice.modeExam') }[state.session.mode], state.session.difficulty ? { L1: t('practice.diffL1'), L2: t('practice.diffL2'), L3: t('practice.diffL3') }[state.session.difficulty] : null].filter(Boolean).join(' · ');

  return (
    <PageShell active="practice" fit>
      <PracticeResultView t={t} subtitle={subtitle} correct={correct} total={total} wrong={wrong} empty={empty} reviewItems={reviewItems} savedIds={savedIds} />
    </PageShell>
  );
}

export default function Page(props: Parameters<typeof PracticeResult>[0]) {
  return (
    <Suspense fallback={<PageSkeleton active="practice" />}>
      <PracticeResult {...props} />
    </Suspense>
  );
}
