import { ExamsBoard } from '@/components/panel/exams-board';
import { ChartIcon } from '@/components/panel/icons';
import { PageHead, PageMain, btnOutline } from '@/components/panel/ui';
import { PageShell } from '@/components/page-shell';
import { mathFormatV1 } from '@/config/exam-format.math-v1';
import { buildExams } from '@/lib/panel/exams';
import { getI18n } from '@/lib/i18n/server';
import { requireParticipant } from '@/lib/participant.server';
import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';

const durationOf = (formats: { duration_min: number } | { duration_min: number }[] | null) => (Array.isArray(formats) ? formats[0] : formats)?.duration_min;
const questionCount = mathFormatV1.sections.reduce((n, s) => n + (s.to - s.from + 1), 0);
const maxScore = mathFormatV1.scoring.scale[mathFormatV1.scoring.scale.length - 1][1];

export default async function ExamsPage() {
  const [{ t }, participant] = await Promise.all([getI18n(), requireParticipant('/exams')]);
  const supabase = await createClient();

  const [exams, active, done] = await Promise.all([
    supabase
      .from('exams')
      .select('id, title, sort, status, exam_formats(duration_min)')
      .in('status', ['published', 'draft', 'archived'])
      .order('sort')
      .order('published_at', { ascending: false }),
    supabase.from('attempts').select('id, exam_id').eq('status', 'in_progress'),
    supabase.from('attempts').select('id, exam_id, scaled_score, submitted_at').eq('status', 'submitted').order('submitted_at', { ascending: false }).limit(500),
  ]);
  // RLS: nashr etilgan variantlar hamma ishtirokchiga ochiq (Pro talab qilinmaydi).
  for (const r of [exams, active, done]) if (r.error) throw new Error(`exams: ${r.error.message}`);

  const view = buildExams(
    (exams.data ?? []).map((e) => ({ id: e.id, title: e.title, minutes: durationOf(e.exam_formats) ?? mathFormatV1.durationMin })),
    (done.data ?? []).filter((a) => a.submitted_at).map((a) => ({ id: a.id, examId: a.exam_id, score: a.scaled_score === null ? null : Number(a.scaled_score), submittedAt: a.submitted_at! })),
    (active.data ?? []).map((a) => ({ id: a.id, examId: a.exam_id })),
  );

  return (
    <PageShell active="exams" fullName={participant.fullName}>
      <PageMain>
        <PageHead
          title={t('exams.heading')}
          lead={t('exams.lead', { n: questionCount, minutes: mathFormatV1.durationMin })}
          action={
            <Link href="/history" className={btnOutline()}>
              <ChartIcon size={18} />
              {t('nav.history')}
            </Link>
          }
        />
        {view.total === 0 ? <p className="text-[17px] font-[500] text-[#64617c]">{t('exams.none')}</p> : <ExamsBoard view={view} maxScore={maxScore} questions={questionCount} />}
      </PageMain>
    </PageShell>
  );
}
