import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ExamIntro } from '@/components/panel/exam-intro';
import { PageShell } from '@/components/page-shell';
import { PageSkeleton } from '@/components/page-skeleton';
import { mathFormatV1 } from '@/config/exam-format.math-v1';
import { getI18n } from '@/lib/i18n/server';
import { requireParticipant } from '@/lib/participant.server';
import { createClient } from '@/lib/supabase/server';

async function ExamIntroPageContent({ params }: PageProps<'/exams/[examId]'>) {
  const { examId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(examId)) notFound();
  const [{ t }, participant] = await Promise.all([getI18n(), requireParticipant(`/exams/${examId}`)]);

  const supabase = await createClient();
  const { data: exam, error } = await supabase.from('exams').select('id, title, exam_formats(duration_min)').eq('id', examId).maybeSingle();
  if (error) throw new Error(`exams: ${error.message}`);
  if (!exam) notFound();

  const formats = exam.exam_formats;
  const minutes = (Array.isArray(formats) ? formats[0] : formats)?.duration_min ?? mathFormatV1.durationMin;

  return (
    <PageShell active="exams" fullName={participant.fullName}>
      <ExamIntro examId={examId} title={exam.title} minutes={minutes} t={t} />
    </PageShell>
  );
}

// Kontent URL ma'lumotiga (params/searchParams) bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function ExamIntroPage(props: Parameters<typeof ExamIntroPageContent>[0]) {
  return (
    <Suspense fallback={<PageSkeleton active="exams" />}>
      <ExamIntroPageContent {...props} />
    </Suspense>
  );
}
