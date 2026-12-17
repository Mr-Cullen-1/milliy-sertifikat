import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ICONS } from '@/components/admin/icons';
import { ReportActions, REPORT_POLICY } from '@/components/admin/report-actions';
import { Badge, Card, DetailRows, DifficultyBadge, InfoBar, LinkBtn, PageHeader, QUESTION_STATUS, SegTabs } from '@/components/admin/ui';
import { QuestionView } from '@/components/exam/question-view';
import { Markdown } from '@/components/math/markdown';
import { BlockSkeleton } from '@/components/page-skeleton';
import { requireAdmin } from '@/lib/auth/admin';
import { first, fmtDateTime, fmtPct, uuidLike } from '@/lib/admin/format';
import { blockLabel, REPORT_CONTEXT, REPORT_REASON, REPORT_STATUS } from '@/lib/admin/labels';
import { availableLangs, describeKey, localize, type QuestionRow } from '@/lib/admin/question';
import { questionAnalysisSchema, questionReportsSchema } from '@/lib/admin/schemas';
import { loadTopics } from '@/lib/admin/topics';
import { LANGS, type Lang } from '@/lib/i18n/config';
import { createClient } from '@/lib/supabase/server';
import { QuestionActions } from './question-actions';

const TYPE_FULL = { y1: 'Y-1 · Yopiq test', y2: 'Y-2 · Moslashtirish', o: 'O · Ochiq javob' } as const;

async function AdminQuestionPreviewContent({ params, searchParams }: PageProps<'/admin/questions/[id]'>) {
  const [{ id }, sp, admin] = await Promise.all([params, searchParams, requireAdmin()]);
  if (!uuidLike(id)) notFound();
  const lang: Lang = LANGS.find((l) => l === sp.lang) ?? 'uz';

  const supabase = await createClient();
  const [q, key, usage, analysisRes, reportsRes, topics] = await Promise.all([
    supabase.from('questions').select('*').eq('id', id).maybeSingle(),
    supabase.from('question_keys').select('key_json').eq('question_id', id).maybeSingle(),
    supabase.from('exam_items').select('position, exam_id, exams(title, code, status)').eq('question_id', id),
    supabase.rpc('admin_question_analysis', { p_question: id }),
    supabase.rpc('admin_question_reports', { p_question: id }),
    loadTopics(supabase),
  ]);
  if (q.error) throw new Error(`questions: ${q.error.message}`);
  if (!q.data) notFound();
  if (analysisRes.error) throw new Error(`admin_question_analysis: ${analysisRes.error.message}`);
  if (reportsRes.error) throw new Error(`admin_question_reports: ${reportsRes.error.message}`);
  const row = q.data;
  const analysis = questionAnalysisSchema.parse(analysisRes.data);
  const reports = questionReportsSchema.parse(reportsRes.data);
  const openReports = reports.filter((r) => r.status === 'open');

  // Oldingi / keyingi savol: shu zaxira ichida ID tartibida
  const [prev, next] = row.external_id
    ? await Promise.all([
        supabase.from('questions').select('id').eq('pool', row.pool).lt('external_id', row.external_id).order('external_id', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('questions').select('id').eq('pool', row.pool).gt('external_id', row.external_id).order('external_id', { ascending: true }).limit(1).maybeSingle(),
      ])
    : [null, null];

  const view = localize(row as unknown as QuestionRow, lang);
  const st = QUESTION_STATUS[row.status]!;
  const available = availableLangs(row);
  const keyText = describeKey(row.type, key.data?.key_json);
  const used = (usage.data ?? []).map((u) => ({ position: u.position, examId: u.exam_id, exam: first(u.exams) }));
  const correctLetter = row.type === 'y1' ? (key.data?.key_json as { correct?: string } | null)?.correct : undefined;
  const topic = topics.get(row.primary_topic_id);
  const answered = analysis.mock.answered + analysis.practice.answered;
  const correct = analysis.mock.correct + analysis.practice.correct;
  const wrongChoice = Object.entries(analysis.mock.choices)
    .filter(([k]) => k !== correctLetter)
    .sort((a, b) => b[1] - a[1])[0];
  const withLang = (l: string) => `/admin/questions/${id}${l === 'uz' ? '' : `?lang=${l}`}`;
  const navBtn = 'inline-flex h-10 items-center gap-1.5 rounded-xl border border-line-strong bg-white px-3.5 text-[14px] font-bold text-ink hover:bg-surface';
  const navOff = 'inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 text-[14px] font-bold text-faint';
  const backHref = row.pool === 'practice' ? '/admin/questions?pool=practice' : '/admin/questions';

  return (
    <>
      <PageHeader
        title={row.external_id ?? row.id.slice(0, 8)}
        description={topic ? `${topic.name} / ${row.primary_topic_id}-mavzu / ${blockLabel(row.block_id)}` : blockLabel(row.block_id)}
        crumbs={[{ label: row.pool === 'practice' ? 'Mashq savollari' : 'Savollar banki', href: backHref }, { label: row.external_id ?? row.id.slice(0, 8) }]}
      >
        <Badge dot tone={st.tone}>
          {st.label}
        </Badge>
        {row.pool === 'practice' && <Badge tone="purple">mashq zaxirasi</Badge>}
        {prev?.data ? (
          <Link href={`/admin/questions/${prev.data.id}`} className={navBtn}>
            <ICONS.chevleft width={16} height={16} /> Oldingi
          </Link>
        ) : (
          <span className={navOff}>
            <ICONS.chevleft width={16} height={16} /> Oldingi
          </span>
        )}
        {next?.data ? (
          <Link href={`/admin/questions/${next.data.id}`} className={navBtn}>
            Keyingi <ICONS.chevron width={16} height={16} />
          </Link>
        ) : (
          <span className={navOff}>
            Keyingi <ICONS.chevron width={16} height={16} />
          </span>
        )}
        <QuestionActions questionId={id} status={row.status} role={admin.role} />
      </PageHeader>

      {openReports.length > 0 && (
        <InfoBar tone="warn" icon="flag" title={`${openReports.length} ta ochiq xabar`}>
          O&apos;quvchilar bu savolda xato borligini yuborgan.{' '}
          <Link href="#xabarlar" className="font-bold underline">
            Xabarlarni ko&apos;rish
          </Link>
        </InfoBar>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card
            title="O'quvchi ko'rinishi"
            actions={<SegTabs label="Til" items={LANGS.map((l) => ({ label: available.includes(l) ? l.toUpperCase() : `${l.toUpperCase()} ·yo'q`, href: withLang(l), active: l === lang }))} />}
          >
            {!view.translated && <InfoBar tone="info">Bu tilda tarjima yo&apos;q: o&apos;quvchi o&apos;zbekcha matnni ko&apos;radi.</InfoBar>}
            {view.payload ? (
              <div className="rounded-2xl border border-line bg-white p-5">
                <div className="mb-3 flex items-center justify-between gap-3 text-[13px] font-bold">
                  <span className="rounded-md bg-accent-soft px-2 py-0.5 text-accent">{used[0] ? `${used[0].position}-savol` : 'Savol'}</span>
                  {row.est_seconds ? (
                    <span className="inline-flex items-center gap-1.5 text-muted">
                      <ICONS.clock width={15} height={15} /> {row.est_seconds} soniya
                    </span>
                  ) : null}
                </div>
                <QuestionView item={{ position: 0, questionId: row.id, blockName: blockLabel(row.block_id), stemMd: view.stem, payload: view.payload }} value={undefined} onChange={() => {}} />
              </div>
            ) : (
              <InfoBar tone="danger" title="Payload yaroqsiz">
                {view.payloadError}
              </InfoBar>
            )}
          </Card>

          <Card title="Yechim" actions={<Badge tone="purple">Faqat xodimlar uchun</Badge>}>
            {view.solution ? <Markdown className="text-[16px] font-medium text-ink">{view.solution}</Markdown> : <p className="text-[14px] font-medium text-muted">Yechim yo&apos;q</p>}
          </Card>

          {reports.length > 0 && (
            <div id="xabarlar" className="scroll-mt-24">
              <Card title="Xabarlar" description="O'quvchilar yuborgan «savolda xato bor» xabarlari." actions={openReports.length > 0 ? <ReportActions questionId={id} /> : undefined}>
                {openReports.length > 0 && <InfoBar tone="info">{REPORT_POLICY}</InfoBar>}
                <ul className="flex flex-col divide-y divide-line">
                  {reports.map((r) => (
                    <li key={r.id} className="flex flex-col gap-1 py-2.5 text-[14px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge dot tone={REPORT_STATUS[r.status]!.tone}>
                          {REPORT_STATUS[r.status]!.label}
                        </Badge>
                        <b>{REPORT_REASON[r.reason] ?? r.reason}</b>
                        <span className="text-[12px] font-semibold text-muted">
                          {r.source === 'android' ? 'Android' : 'Veb'}
                          {r.context ? ` · ${REPORT_CONTEXT[r.context] ?? r.context}` : ''} · {fmtDateTime(r.created_at)}
                        </span>
                      </div>
                      {r.note && <p className="font-medium text-ink">«{r.note}»</p>}
                      {r.resolution_note && <p className="text-[13px] font-medium text-muted">Javob: {r.resolution_note}</p>}
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <Card title="Javob kaliti">
            <p className="rounded-xl bg-success-soft px-4 py-3 text-[18px] font-extrabold text-success-ink">{keyText}</p>
            <details className="group text-[13px] text-muted">
              <summary className="flex cursor-pointer list-none items-center justify-between font-bold select-none [&::-webkit-details-marker]:hidden">
                JSON ko&apos;rinishi <ICONS.chevron width={16} height={16} className="rotate-90 transition group-open:-rotate-90" />
              </summary>
              <pre className="mt-2 overflow-x-auto rounded-lg bg-surface p-3 text-[13px] font-medium text-ink">{JSON.stringify(key.data?.key_json ?? null, null, 2)}</pre>
            </details>
          </Card>

          <Card title="Savol ma'lumotlari">
            <DetailRows
              items={[
                { label: 'Tur', value: TYPE_FULL[row.type] },
                { label: 'Qiyinlik', value: <DifficultyBadge level={row.difficulty} /> },
                { label: 'Versiya', value: row.version },
                {
                  label: 'Ishlatilgan',
                  value:
                    used.length === 0 ? (
                      '—'
                    ) : (
                      <span className="flex flex-col items-end gap-0.5">
                        {used.map((u) => (
                          <Link key={u.examId} href={`/admin/exams/${u.examId}`} className="inline-flex items-center gap-1 text-accent hover:underline">
                            Variant {u.exam?.code ?? u.exam?.title} · {u.position}-savol <ICONS.external width={13} height={13} />
                          </Link>
                        ))}
                      </span>
                    ),
                },
                { label: 'Javoblar', value: answered.toLocaleString('ru-RU') },
                { label: "To'g'ri javoblar", value: answered > 0 ? fmtPct(correct, answered) : '—' },
              ]}
            />
          </Card>

          {(view.mistake || wrongChoice) && (
            <InfoBar tone="warn" icon="bulb" title="Ko'p uchraydigan xato">
              {view.mistake ?? `Eng ko'p tanlangan noto'g'ri javob: ${wrongChoice![0]} (${wrongChoice![1]} ta javob).`}
            </InfoBar>
          )}
          <LinkBtn href={backHref}>Ro&apos;yxatga qaytish</LinkBtn>
        </div>
      </div>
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
