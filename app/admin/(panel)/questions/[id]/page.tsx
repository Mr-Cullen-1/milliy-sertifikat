import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ReportActions, REPORT_POLICY } from '@/components/admin/report-actions';
import { Badge, Card, linkClass, Meta, Notice, PageHeader, QUESTION_STATUS, Stat } from '@/components/admin/ui';
import { QuestionView } from '@/components/exam/question-view';
import { Markdown } from '@/components/math/markdown';
import { BlockSkeleton } from '@/components/page-skeleton';
import { requireAdmin } from '@/lib/auth/admin';
import { first, fmtDateTime, fmtPct, fmtSeconds, uuidLike } from '@/lib/admin/format';
import { blockLabel, REPORT_CONTEXT, REPORT_REASON, REPORT_STATUS, TYPE_LABEL } from '@/lib/admin/labels';
import { availableLangs, describeKey, localize, type QuestionRow } from '@/lib/admin/question';
import { questionAnalysisSchema, questionReportsSchema } from '@/lib/admin/schemas';
import { LANGS, type Lang } from '@/lib/i18n/config';
import { createClient } from '@/lib/supabase/server';
import { QuestionActions } from './question-actions';

async function AdminQuestionPreviewContent({ params, searchParams }: PageProps<'/admin/questions/[id]'>) {
  const [{ id }, sp, admin] = await Promise.all([params, searchParams, requireAdmin()]);
  if (!uuidLike(id)) notFound();
  const lang: Lang = LANGS.find((l) => l === sp.lang) ?? 'uz';

  const supabase = await createClient();
  const [q, key, usage, analysisRes, reportsRes] = await Promise.all([
    supabase.from('questions').select('*').eq('id', id).maybeSingle(),
    supabase.from('question_keys').select('key_json').eq('question_id', id).maybeSingle(),
    supabase.from('exam_items').select('position, exam_id, exams(title, code, status)').eq('question_id', id),
    supabase.rpc('admin_question_analysis', { p_question: id }),
    supabase.rpc('admin_question_reports', { p_question: id }),
  ]);
  if (q.error) throw new Error(`questions: ${q.error.message}`);
  if (!q.data) notFound();
  if (analysisRes.error) throw new Error(`admin_question_analysis: ${analysisRes.error.message}`);
  if (reportsRes.error) throw new Error(`admin_question_reports: ${reportsRes.error.message}`);
  const row = q.data;
  const analysis = questionAnalysisSchema.parse(analysisRes.data);
  const reports = questionReportsSchema.parse(reportsRes.data);
  const openReports = reports.filter((r) => r.status === 'open');

  const view = localize(row as unknown as QuestionRow, lang);
  const st = QUESTION_STATUS[row.status]!;
  const available = availableLangs(row);
  const keyText = describeKey(row.type, key.data?.key_json);
  const used = (usage.data ?? []).map((u) => ({ position: u.position, examId: u.exam_id, exam: first(u.exams) }));
  const correctLetter = row.type === 'y1' ? (key.data?.key_json as { correct?: string } | null)?.correct : undefined;
  const mockRate = fmtPct(analysis.mock.correct, analysis.mock.answered);
  const practiceRate = fmtPct(analysis.practice.correct, analysis.practice.answered);

  return (
    <>
      <PageHeader
        title={row.external_id ?? row.id.slice(0, 8)}
        crumbs={[{ label: 'Savollar', href: '/admin/questions' }, { label: row.external_id ?? row.id.slice(0, 8) }]}
      >
        <Badge tone={st.tone}>{st.label}</Badge>
        {row.pool === 'practice' && <Badge tone="purple">mashq zaxirasi</Badge>}
        <QuestionActions questionId={id} status={row.status} role={admin.role} />
      </PageHeader>

      {openReports.length > 0 && (
        <Notice tone="warn" title={`${openReports.length} ta ochiq xabar`}>
          Quyidagi «Xabarlar» bo&apos;limini ko&apos;ring.
        </Notice>
      )}

      <Card>
        <Meta
          items={[
            { label: 'Tur', value: TYPE_LABEL[row.type] },
            { label: "Bo'lim", value: blockLabel(row.block_id) },
            { label: 'Mavzu №', value: row.primary_topic_id },
            { label: 'Qiyinlik', value: row.difficulty },
            { label: 'Taxminiy vaqt', value: row.est_seconds ? `${row.est_seconds} s` : '—' },
            { label: 'Versiya', value: row.version },
            { label: 'Yaratilgan', value: fmtDateTime(row.created_at) },
            {
              label: 'Ishlatilgan variantlar',
              value:
                used.length === 0 ? (
                  '—'
                ) : (
                  <span className="flex flex-wrap gap-x-3">
                    {used.map((u) => (
                      <Link key={u.examId} href={`/admin/exams/${u.examId}`} className={linkClass}>
                        {u.exam?.code ?? u.exam?.title} #{u.position}
                      </Link>
                    ))}
                  </span>
                ),
            },
          ]}
        />
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Mockda to'g'ri" value={mockRate} hint={`${analysis.mock.answered} ta javob · o'rt. vaqt ${fmtSeconds(analysis.mock.avg_time)}`} />
        <Stat label="Mashqda to'g'ri" value={practiceRate} hint={`${analysis.practice.answered} ta javob`} />
        <Stat label="Tanlangan variantlar (mock)" value={<span className="text-[16px]">{Object.keys(analysis.mock.choices).length ? Object.entries(analysis.mock.choices).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}:${n}`).join('  ') : '—'}</span>} hint={correctLetter ? `kalit: ${correctLetter}` : undefined} />
        <Stat label="Xabarlar" value={reports.length} hint={`ochiq: ${openReports.length}`} tone={openReports.length ? 'warn' : 'default'} />
      </div>

      <Card title={`Ko'rinishi (${lang.toUpperCase()}): talaba shunday ko'radi`}>
        <div className="flex flex-wrap gap-1.5" aria-label="Til">
          {LANGS.map((l) => (
            <Link
              key={l}
              href={`/admin/questions/${id}?lang=${l}`}
              aria-current={l === lang ? 'true' : undefined}
              className={
                'rounded-lg border px-3 py-1 text-[13px] font-bold ' +
                (l === lang ? 'border-accent bg-accent-soft text-accent' : 'border-line-strong bg-white text-muted hover:text-ink') +
                (available.includes(l) ? '' : ' opacity-50')
              }
            >
              {l.toUpperCase()}
              {!available.includes(l) && " (yo'q)"}
            </Link>
          ))}
        </div>
        {!view.translated && <Notice tone="info">Bu tilda tarjima yo&apos;q: talaba o&apos;zbekcha matnni ko&apos;radi.</Notice>}
        {view.payload ? (
          <div className="rounded-xl border border-line bg-white p-4">
            <QuestionView item={{ position: 0, questionId: row.id, blockName: blockLabel(row.block_id), stemMd: view.stem, payload: view.payload }} value={undefined} onChange={() => {}} />
          </div>
        ) : (
          <Notice tone="danger" title="Payload yaroqsiz">
            {view.payloadError}
          </Notice>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="To'g'ri javob (kalit)">
          <p className="rounded-lg bg-success-soft px-3 py-2 text-[16px] font-black text-success-ink">{keyText}</p>
          <details className="text-[13px] text-muted">
            <summary className="cursor-pointer font-bold">Xom JSON</summary>
            <pre className="mt-2 overflow-x-auto rounded-lg bg-surface p-3 text-[13px] font-medium text-ink">{JSON.stringify(key.data?.key_json ?? null, null, 2)}</pre>
          </details>
        </Card>
        <Card title="Yechim">
          {view.solution ? <Markdown className="text-[16px] font-medium text-ink">{view.solution}</Markdown> : <p className="text-[14px] font-medium text-muted">Yechim yo&apos;q</p>}
          {view.mistake && (
            <div className="rounded-lg bg-accent-soft p-3">
              <p className="mb-1 text-[12px] font-bold tracking-wide text-accent uppercase">Tipik xato</p>
              <Markdown className="text-[15px] font-medium text-ink">{view.mistake}</Markdown>
            </div>
          )}
        </Card>
      </div>

      <Card title="Xabarlar" description="Talabalar yuborgan «savolda xato bor» xabarlari." actions={openReports.length > 0 ? <ReportActions questionId={id} /> : undefined}>
        {reports.length === 0 ? (
          <p className="text-[14px] font-medium text-muted">Bu savol bo&apos;yicha xabar yo&apos;q.</p>
        ) : (
          <>
            {openReports.length > 0 && <Notice tone="info">{REPORT_POLICY}</Notice>}
            <ul className="flex flex-col divide-y divide-line">
              {reports.map((r) => (
                <li key={r.id} className="flex flex-col gap-1 py-2.5 text-[14px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={REPORT_STATUS[r.status]!.tone}>{REPORT_STATUS[r.status]!.label}</Badge>
                    <b>{REPORT_REASON[r.reason] ?? r.reason}</b>
                    <span className="text-[12px] font-semibold text-muted">
                      {r.user_name || '—'} · {r.source === 'android' ? 'Android' : 'Veb'}
                      {r.context ? ` · ${REPORT_CONTEXT[r.context] ?? r.context}` : ''} · {fmtDateTime(r.created_at)}
                    </span>
                  </div>
                  {r.note && <p className="font-medium text-ink">«{r.note}»</p>}
                  {r.resolution_note && <p className="text-[13px] font-medium text-muted">Javob: {r.resolution_note}</p>}
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </>
  );
}

// Kontent URL ma'lumotiga (params/searchParams) bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function AdminQuestionPreview(props: Parameters<typeof AdminQuestionPreviewContent>[0]) {
  return (
    <Suspense fallback={<BlockSkeleton />}>
      <AdminQuestionPreviewContent {...props} />
    </Suspense>
  );
}
