import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { FilterForm } from '@/components/admin/filter-form';
import { ICONS } from '@/components/admin/icons';
import { ReportDecision } from '@/components/admin/report-decision';
import { Badge, Card, EmptyState, IconTile, InfoBar, LinkBtn, ListCard, PageHeader, PillSelect, QUESTION_STATUS, Tabs } from '@/components/admin/ui';
import { QuestionView } from '@/components/exam/question-view';
import { Markdown } from '@/components/math/markdown';
import { BlockSkeleton } from '@/components/page-skeleton';
import { first, fmtClock, fmtDate, fmtDateTime, strParam, uuidLike } from '@/lib/admin/format';
import { blockLabel, REPORT_CONTEXT, REPORT_REASON } from '@/lib/admin/labels';
import { describeKey, localize, type QuestionRow } from '@/lib/admin/question';
import { questionReportsSchema } from '@/lib/admin/schemas';
import { loadTopics } from '@/lib/admin/topics';
import { createClient } from '@/lib/supabase/server';

type Tab = 'reports' | 'question' | 'history';
const SHOWN = 5;
const REASON_TONE: Record<string, 'red' | 'orange' | 'blue' | 'purple' | 'gray'> = { wrong_key: 'red', wrong_text: 'orange', wrong_translation: 'blue', figure: 'purple', other: 'gray' };

async function AdminReportDetailContent({ params, searchParams }: PageProps<'/admin/reports/[question]'>) {
  const [{ question: id }, sp] = await Promise.all([params, searchParams]);
  if (!uuidLike(id)) notFound();
  const tab: Tab = (['question', 'history'] as const).find((t) => t === strParam(sp.tab)) ?? 'reports';
  const reason = strParam(sp.reason);
  const all = strParam(sp.all) === '1';

  const supabase = await createClient();
  const [q, key, usage, reportsRes, topics] = await Promise.all([
    supabase.from('questions').select('*').eq('id', id).maybeSingle(),
    supabase.from('question_keys').select('key_json').eq('question_id', id).maybeSingle(),
    supabase.from('exam_items').select('position, exams(code, title)').eq('question_id', id),
    supabase.rpc('admin_question_reports', { p_question: id }),
    loadTopics(supabase),
  ]);
  if (q.error) throw new Error(`questions: ${q.error.message}`);
  if (!q.data) notFound();
  if (reportsRes.error) throw new Error(`admin_question_reports: ${reportsRes.error.message}`);
  const row = q.data;
  const reports = questionReportsSchema.parse(reportsRes.data);
  const open = reports.filter((r) => r.status === 'open');
  const decided = reports.filter((r) => r.status !== 'open');
  const students = new Map<string, number>();
  for (const r of [...reports].reverse()) if (!students.has(r.user_id)) students.set(r.user_id, students.size + 1);
  const st = QUESTION_STATUS[row.status]!;
  const topic = topics.get(row.primary_topic_id);
  const place = (usage.data ?? []).map((u) => `${first(u.exams)?.code ?? first(u.exams)?.title} · ${u.position}-savol`).join(', ');
  const base = `/admin/reports/${id}`;
  const tabHref = (t: Tab) => `${base}${t === 'reports' ? '' : `?tab=${t}`}`;
  const reasonRows = reports.filter((r) => !reason || r.reason === reason);
  const visible = all ? reasonRows : reasonRows.slice(0, SHOWN);
  const view = localize(row as unknown as QuestionRow, 'uz');

  // Qarorlar tarixi: bir vaqtda yopilgan xabarlar bitta qaror
  const decisions = [...new Map(decided.map((r) => [`${r.resolved_at}|${r.status}|${r.resolution_note}`, r])).values()].sort((a, b) => Date.parse(b.resolved_at ?? '') - Date.parse(a.resolved_at ?? ''));

  return (
    <>
      <PageHeader
        title={row.external_id ?? row.id.slice(0, 8)}
        description={`${place ? `Variant ${place}` : row.pool === 'practice' ? 'Mashq zaxirasi' : 'Variantda ishlatilmagan'} · ${topic?.name ?? blockLabel(row.block_id)}`}
        crumbs={[{ label: 'Xabarlar', href: '/admin/reports' }, { label: row.external_id ?? row.id.slice(0, 8) }]}
      >
        <Badge dot tone={st.tone}>
          {st.label}
        </Badge>
        <LinkBtn href={`/admin/questions/${id}`}>
          Savolni ochish <ICONS.external width={14} height={14} />
        </LinkBtn>
      </PageHeader>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <ListCard>
          <Tabs
            items={[
              { label: 'Xabarlar', href: tabHref('reports'), active: tab === 'reports', count: reports.length },
              { label: 'Savol va yechim', href: tabHref('question'), active: tab === 'question' },
              { label: 'Qarorlar tarixi', href: tabHref('history'), active: tab === 'history', count: decisions.length },
            ]}
          />
          {tab === 'reports' && (
            <>
              <FilterForm basePath={base} clearHref={base} hasActive={!!reason}>
                <p className="text-[15px] font-bold">
                  {students.size} nafar o&apos;quvchidan {reports.length} ta xabar
                </p>
                <div className="ml-auto">
                  <PillSelect name="reason" value={reason} label="Barcha sabablar" options={Object.entries(REPORT_REASON).map(([value, label]) => ({ value, label }))} />
                </div>
              </FilterForm>
              {visible.length === 0 ? (
                <div className="p-6">
                  <EmptyState title="Xabar topilmadi" hint="Sabab filtrini o'zgartiring." />
                </div>
              ) : (
                <ul className="flex flex-col divide-y divide-line">
                  {visible.map((r) => (
                    <li key={r.id} className="flex items-start gap-3.5 px-5 py-4">
                      <IconTile icon="flag" tone={REASON_TONE[r.reason] ?? 'gray'} size={38} />
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2 text-[14px]">
                          <b>O&apos;quvchi {students.get(r.user_id)}</b>
                          <Badge tone={REASON_TONE[r.reason] === 'red' ? 'red' : 'gray'}>{REPORT_REASON[r.reason] ?? r.reason}</Badge>
                          {r.status !== 'open' && <Badge tone="green">yopilgan</Badge>}
                          <span className="ml-auto text-[12.5px] font-semibold text-muted">
                            {fmtDate(r.created_at)} · {fmtClock(r.created_at)}
                          </span>
                        </div>
                        <p className="text-[14.5px] leading-6 font-medium text-ink">{r.note || <span className="text-muted">Izoh qoldirilmagan</span>}</p>
                        <p className="text-[12px] font-semibold text-muted">
                          {r.source === 'android' ? 'Android' : 'Veb'}
                          {r.context ? ` · ${REPORT_CONTEXT[r.context] ?? r.context}` : ''}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {!all && reasonRows.length > SHOWN && (
                <div className="border-t border-line px-5 py-3.5">
                  <Link href={`${base}?${new URLSearchParams({ ...(reason ? { reason } : {}), all: '1' })}`} className="inline-flex items-center gap-1.5 text-[14.5px] font-bold text-accent hover:underline">
                    Yana {reasonRows.length - SHOWN} ta xabar <ICONS.chevron width={14} height={14} className="rotate-90" />
                  </Link>
                </div>
              )}
            </>
          )}

          {tab === 'question' && (
            <div className="flex flex-col gap-4 p-5">
              {view.payload ? (
                <div className="rounded-2xl border border-line p-5">
                  <QuestionView item={{ position: 0, questionId: row.id, blockName: blockLabel(row.block_id), stemMd: view.stem, payload: view.payload }} value={undefined} onChange={() => {}} />
                </div>
              ) : (
                <InfoBar tone="danger" title="Payload yaroqsiz">
                  {view.payloadError}
                </InfoBar>
              )}
              <p className="rounded-xl bg-success-soft px-4 py-3 text-[16px] font-extrabold text-success-ink">Kalit: {describeKey(row.type, key.data?.key_json)}</p>
              {view.solution && (
                <div className="rounded-2xl border border-line p-5">
                  <h3 className="mb-2 font-heading text-[16px] font-semibold">Yechim</h3>
                  <Markdown className="text-[16px] font-medium text-ink">{view.solution}</Markdown>
                </div>
              )}
            </div>
          )}

          {tab === 'history' &&
            (decisions.length === 0 ? (
              <div className="p-6">
                <EmptyState title="Qaror hali yo'q" hint="Xabarlar yopilgach, qaror va izoh shu yerda saqlanadi." />
              </div>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {decisions.map((d) => (
                  <li key={`${d.resolved_at}-${d.id}`} className="flex flex-col gap-1.5 px-5 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge dot tone={d.status === 'resolved' ? 'green' : 'gray'}>
                        {d.status === 'resolved' ? 'Xato tasdiqlandi' : 'Rad etildi'}
                      </Badge>
                      <span className="ml-auto text-[12.5px] font-semibold text-muted">{fmtDateTime(d.resolved_at)}</span>
                    </div>
                    <p className="text-[14.5px] leading-6 font-medium">{d.resolution_note || <span className="text-muted">Izohsiz</span>}</p>
                  </li>
                ))}
              </ul>
            ))}
        </ListCard>

        <div className="flex min-w-0 flex-col gap-5">
          {open.length > 0 ? (
            <Card title="Qaror" description={`${open.length} ta ochiq xabar yopiladi`}>
              <ReportDecision questionId={id} published={row.status === 'published'} />
            </Card>
          ) : (
            <Card title="Qaror">
              <InfoBar tone="ok" icon="check">
                Ochiq xabar qolmadi. Qaror tarixi «Qarorlar tarixi» bo&apos;limida.
              </InfoBar>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

// Kontent URL ma'lumotiga (params/searchParams) bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function AdminReportDetailPage(props: Parameters<typeof AdminReportDetailContent>[0]) {
  return (
    <Suspense fallback={<BlockSkeleton />}>
      <AdminReportDetailContent {...props} />
    </Suspense>
  );
}
