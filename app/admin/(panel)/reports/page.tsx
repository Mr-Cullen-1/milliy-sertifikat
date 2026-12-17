import Link from 'next/link';
import { Suspense } from 'react';
import { FilterForm } from '@/components/admin/filter-form';
import { ICONS } from '@/components/admin/icons';
import { ReportActions } from '@/components/admin/report-actions';
import { Badge, DetailRows, EmptyState, InfoBar, ListCard, MasterDetail, PageHeader, Pager, PillSelect, QUESTION_STATUS, Row, SearchBox, SidePanel, Table, Tabs } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { first, fmtClock, fmtDate, fmtDateTime, pageParam, strParam } from '@/lib/admin/format';
import { REPORT_REASON, REPORT_STATUS } from '@/lib/admin/labels';
import { PAGE_SIZE, questionReportsSchema, reportsPageSchema } from '@/lib/admin/schemas';
import { createClient } from '@/lib/supabase/server';

const STATUSES = ['open', 'resolved', 'rejected'] as const;
const SORTS = ['new', 'old', 'many'] as const;
const oneOf = <T extends string>(list: readonly T[], v: string | undefined): T | undefined => list.find((x) => x === v);

async function AdminReportsContent({ searchParams }: PageProps<'/admin/reports'>) {
  const sp = await searchParams;
  const page = pageParam(sp.page);
  const status = oneOf(STATUSES, strParam(sp.status)) ?? 'open';
  const q = strParam(sp.q)?.slice(0, 40).toLowerCase();
  const exam = strParam(sp.exam);
  const reason = oneOf(Object.keys(REPORT_REASON), strParam(sp.reason));
  const sort = oneOf(SORTS, strParam(sp.sort)) ?? 'new';
  const sel = strParam(sp.sel);

  const supabase = await createClient();
  // Xabar guruhlari soni kam: bir marta o'qilib, qidiruv va saralash xotirada bajariladi
  const [res, ...counts] = await Promise.all([
    supabase.rpc('admin_reports', { p_status: status, p_limit: 500, p_offset: 0 }),
    ...STATUSES.map((s) => supabase.rpc('admin_reports', { p_status: s, p_limit: 1, p_offset: 0 })),
  ]);
  if (res.error) throw new Error(`admin_reports: ${res.error.message}`);
  const data = reportsPageSchema.parse(res.data);
  const total = (i: number) => Number((counts[i]?.data as { total?: number } | null)?.total ?? 0);

  const examCodes = [...new Set(data.rows.flatMap((r) => r.exams))].sort();
  const topReason = (r: (typeof data.rows)[number]) => Object.entries(r.reasons).sort((a, b) => b[1] - a[1])[0]?.[0];
  const filtered = data.rows
    .filter((r) => (!q || (r.external_id ?? '').toLowerCase().includes(q)) && (!exam || r.exams.includes(exam)) && (!reason || (r.reasons[reason] ?? 0) > 0))
    .sort((a, b) => (sort === 'many' ? b.reports - a.reports : sort === 'old' ? Date.parse(a.last_at) - Date.parse(b.last_at) : Date.parse(b.last_at) - Date.parse(a.last_at)));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const selected = sel === 'none' ? undefined : (rows.find((r) => r.question_id === sel) ?? rows[0]);

  const filters = { q, exam, reason, sort: sort === 'new' ? undefined : sort };
  const hasFilters = !!(q || exam || reason);
  const qsOf = (over: Record<string, string | undefined>) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries({ status: status === 'open' ? undefined : status, ...filters, ...over })) if (v) qs.set(k, String(v));
    return qs.size ? `/admin/reports?${qs}` : '/admin/reports';
  };
  const tab = (s: (typeof STATUSES)[number]) => `/admin/reports${s === 'open' ? '' : `?status=${s}`}`;

  // Tanlangan savol: izohlar va variantdagi o'rni
  const [detail, usage] = selected
    ? await Promise.all([supabase.rpc('admin_question_reports', { p_question: selected.question_id }), supabase.from('exam_items').select('position, exams(code, title)').eq('question_id', selected.question_id)])
    : [null, null];
  const notes = detail?.data ? questionReportsSchema.parse(detail.data).filter((r) => r.note).slice(0, 4) : [];
  const where = (usage?.data ?? []).map((u) => `${first(u.exams)?.code ?? first(u.exams)?.title} · ${u.position}-savol`).join(', ');

  const stateBadge = (s: 'open' | 'resolved' | 'rejected') => (
    <Badge dot tone={REPORT_STATUS[s]!.tone}>
      {s === 'open' ? 'Ochiq' : s === 'resolved' ? 'Yopilgan' : 'Rad etilgan'}
    </Badge>
  );

  const list = (
    <ListCard>
      <Tabs
        items={[
          { label: 'Ochiq', href: tab('open'), active: status === 'open', count: total(0) },
          { label: 'Yopilgan', href: tab('resolved'), active: status === 'resolved', count: total(1) },
          { label: 'Rad etilgan', href: tab('rejected'), active: status === 'rejected', count: total(2) },
        ]}
      />
      <FilterForm basePath="/admin/reports" keep={{ status: status === 'open' ? undefined : status }} clearHref={tab(status)} hasActive={hasFilters}>
        <SearchBox value={q} placeholder="Savol ID bo'yicha qidirish" />
        <PillSelect name="exam" value={exam} label="Barcha variantlar" options={examCodes.map((c) => ({ value: c, label: `Variant ${c}` }))} />
        <PillSelect name="reason" value={reason} label="Barcha sabablar" options={Object.entries(REPORT_REASON).map(([value, label]) => ({ value, label }))} />
        <select name="sort" defaultValue={sort} aria-label="Saralash" className="h-11 rounded-xl border border-line-strong bg-white px-3.5 text-[14.5px] font-medium text-ink outline-none focus:border-accent focus:ring-4 focus:ring-accent/15">
          <option value="new">Eng yangi</option>
          <option value="old">Eng eski</option>
          <option value="many">Eng ko&apos;p xabar</option>
        </select>
      </FilterForm>

      {rows.length === 0 ? (
        <div className="p-6">
          {hasFilters ? (
            <EmptyState title="Filtrga mos xabar topilmadi" hint="Filtrlarni o'zgartiring." />
          ) : (
            <EmptyState
              title={status === 'open' ? "Ochiq xabar yo'q" : "Xabar yo'q"}
              hint={status === 'open' ? "O'quvchilar imtihon tahlili, mashq yechimi yoki xatolar daftarida «Savolda xato bor» ni bosganda shu yerda ko'rinadi." : undefined}
            />
          )}
        </div>
      ) : (
        <Table bare caption="Savol xabarlari" columns={['Savol', 'Variant', { label: "O'quvchilar", right: true }, 'Sabab', 'Oxirgi xabar', 'Holat']}>
          {rows.map((r) => {
            const tr = topReason(r);
            return (
              <Row key={r.question_id} href={qsOf({ page: page > 1 ? String(page) : undefined, sel: r.question_id })} selected={selected?.question_id === r.question_id} keepScroll>
                <td className="font-bold whitespace-nowrap">
                  {r.external_id ?? r.question_id.slice(0, 8)}
                  {r.question_status !== 'published' && (
                    <span className="ml-1.5 align-middle">
                      <Badge tone={QUESTION_STATUS[r.question_status]!.tone}>{QUESTION_STATUS[r.question_status]!.label}</Badge>
                    </span>
                  )}
                </td>
                <td className="whitespace-nowrap">{r.pool === 'practice' ? <Badge tone="purple">mashq</Badge> : r.exams.length ? r.exams.join(', ') : '—'}</td>
                <td className="text-right whitespace-nowrap tabular-nums">{r.users} nafar</td>
                <td className="max-w-[200px] truncate">{tr ? (REPORT_REASON[tr] ?? tr) : '—'}</td>
                <td className="whitespace-nowrap text-ink-soft">{fmtClock(r.last_at)}</td>
                <td>{stateBadge(status)}</td>
              </Row>
            );
          })}
        </Table>
      )}
      <Pager basePath="/admin/reports" params={{ status: status === 'open' ? undefined : status, ...filters }} page={page} total={filtered.length} pageSize={PAGE_SIZE} noun="savol" />
    </ListCard>
  );

  const panel = selected ? (
    <SidePanel title="Xabar tafsiloti" closeHref={qsOf({ page: page > 1 ? String(page) : undefined, sel: 'none' })}>
      <div className="flex items-center justify-between gap-3">
        <b className="text-[18px]">{selected.external_id ?? selected.question_id.slice(0, 8)}</b>
        {stateBadge(status)}
      </div>
      <DetailRows
        items={[
          { label: 'Variant', value: selected.pool === 'practice' ? 'Mashq zaxirasi' : where || '—' },
          { label: "O'quvchilar", value: `${selected.users} nafar` },
          { label: 'Xabarlar', value: selected.reports },
          { label: 'Sabab', value: <span className="inline-block max-w-[200px] text-right">{Object.keys(selected.reasons).map((k) => REPORT_REASON[k] ?? k).join(', ')}</span> },
          { label: 'Oxirgi xabar', value: fmtDateTime(selected.last_at) },
        ]}
      />
      {notes.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-[13px] font-bold text-muted">So&apos;nggi izohlar</p>
          {notes.map((n) => (
            <div key={n.id} className="rounded-xl bg-surface px-3.5 py-3">
              <p className="text-[14px] leading-5 font-medium">{n.note}</p>
              <p className="mt-1 text-[12px] font-semibold text-muted">
                {fmtDate(n.created_at)} · {fmtClock(n.created_at)}
              </p>
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-2 text-[14.5px] font-bold">
        <Link href={`/admin/questions/${selected.question_id}`} className="inline-flex items-center gap-1.5 text-accent hover:underline">
          Savol va yechimni ochish <ICONS.external width={14} height={14} />
        </Link>
        <Link href={`/admin/reports/${selected.question_id}`} className="inline-flex items-center gap-1.5 text-accent hover:underline">
          Batafsil tekshirish <ICONS.arrow width={14} height={14} />
        </Link>
      </div>
      {status === 'open' && <ReportActions questionId={selected.question_id} />}
    </SidePanel>
  ) : undefined;

  return (
    <>
      <PageHeader title="Xabarlar" description="O'quvchilar «Savolda xato bor» tugmasi bilan yuborgan xabarlar, savol bo'yicha guruhlangan." />
      <MasterDetail list={list} panel={panel} />
      <InfoBar tone="info" icon="info">
        Nashr qilingan savol o&apos;zgarmaydi. Xato tasdiqlansa, variantni arxivlang va tuzatilgan nusxani yangi kod bilan yuklang.
      </InfoBar>
    </>
  );
}

// Kontent URL ma'lumotiga (params/searchParams) bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function AdminReportsPage(props: Parameters<typeof AdminReportsContent>[0]) {
  return (
    <Suspense fallback={<BlockSkeleton />}>
      <AdminReportsContent {...props} />
    </Suspense>
  );
}
