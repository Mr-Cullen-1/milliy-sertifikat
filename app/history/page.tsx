import Link from 'next/link';
import { z } from 'zod';
import { PageShell } from '@/components/page-shell';
import { Rich } from '@/components/home/rich';
import { HistoryView, type HistoryRow } from '@/components/panel/history-view';
import { EmptyCard, PageHead, PageMain, btnPrimary } from '@/components/panel/ui';
import { mathFormatV1 } from '@/config/exam-format.math-v1';
import { summarize, topicStatSchema, weakTopics } from '@/lib/exam/stats';
import { formatScore } from '@/lib/format';
import { shortDate } from '@/lib/home/dates';
import { nextLevelFor } from '@/lib/home/derive';
import { bold, pluralKey } from '@/lib/home/text';
import { getI18n } from '@/lib/i18n/server';
import { topicName } from '@/lib/i18n/topics';
import { requireParticipant } from '@/lib/participant.server';
import { createClient } from '@/lib/supabase/server';

const MIN_TOPIC_QUESTIONS = 2;
const CHART_POINTS = 12;

/** Natijalarim: topshirilgan urinishlar (har biri alohida), grafik (oxirgi 12 tagacha), kuchsiz mavzular (kamida 2 savol) va keyingi daraja. */
export default async function HistoryPage() {
  const [{ t, lang }] = await Promise.all([getI18n(), requireParticipant('/history')]);
  const supabase = await createClient();

  const [attempts, exams, topics, stats] = await Promise.all([
    supabase
      .from('attempts')
      .select('id, exam_id, scaled_score, level, submitted_at')
      .eq('status', 'submitted')
      .not('scaled_score', 'is', null)
      .order('submitted_at', { ascending: true }),
    supabase.from('exams').select('id, title'),
    supabase.from('topics').select('id, name_uz'),
    supabase.rpc('get_my_topic_stats'),
  ]);
  for (const r of [attempts, exams, topics, stats]) if (r.error) throw new Error(`history: ${r.error.message}`);

  const title = new Map((exams.data ?? []).map((e) => [e.id, e.title]));
  const uzName = new Map((topics.data ?? []).map((x) => [x.id, x.name_uz]));
  const rows: HistoryRow[] = (attempts.data ?? []).map((a) => ({
    id: a.id,
    exam: title.get(a.exam_id) ?? t('exams.fallbackTitle'),
    dateText: a.submitted_at ? shortDate(a.submitted_at, lang) : '—',
    score: a.scaled_score ?? 0,
    level: a.level,
  }));

  if (rows.length === 0) {
    return (
      <PageShell active="history">
        <PageMain>
          <PageHead title={t('history.heading')} lead={t('history.lead')} />
          <EmptyCard>
            <p>{t('history.empty')}</p>
            <Link href="/exams" className={btnPrimary('px-6')}>
              {t('history.startFirst')}
            </Link>
          </EmptyCard>
        </PageMain>
      </PageShell>
    );
  }

  const summary = summarize(rows.map((r) => r.score));
  const chart = rows.slice(-CHART_POINTS).map((r) => ({ id: r.id, label: r.dateText, score: r.score }));
  const lastScore = rows[rows.length - 1].score;
  const prev = rows.length > 1 ? rows[rows.length - 2].score : null;
  const delta = prev === null ? null : Math.round((lastScore - prev) * 10) / 10;
  const weak = weakTopics(z.array(topicStatSchema).parse(stats.data ?? []), { minTotal: MIN_TOPIC_QUESTIONS }).map((w) => ({
    id: w.topic_id,
    name: topicName(w.topic_id, lang, uzName.get(w.topic_id)),
    correct: w.correct,
    total: w.total,
    pct: w.pct,
  }));

  const levels = mathFormatV1.scoring.levels.map((l) => ({ code: l.code, min: l.min }));
  const { next } = nextLevelFor(lastScore, levels);
  const points = (n: number) => t(`home.p${pluralKey(lang, n)}`, { n: formatScore(n, lang) });
  const target = next ? levels.find((l) => l.code === next.code)?.min : undefined;
  const goal =
    next && target !== undefined
      ? {
          target,
          progress: (lastScore / target) * 100,
          note: <Rich text={t('home.toLevel', { level: next.code, left: bold(points(next.left)) })} boldClassName="font-semibold" />,
        }
      : null;

  return (
    <PageShell active="history">
      <HistoryView
        t={t}
        lang={lang}
        rows={rows}
        chart={chart}
        best={summary.best ?? 0}
        average={summary.average ?? 0}
        delta={delta}
        weak={weak}
        minTopicQuestions={MIN_TOPIC_QUESTIONS}
        goal={goal}
      />
    </PageShell>
  );
}
