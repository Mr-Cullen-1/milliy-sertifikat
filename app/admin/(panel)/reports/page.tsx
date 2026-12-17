import Link from 'next/link';
import { Suspense } from 'react';
import { ReportActions, REPORT_POLICY } from '@/components/admin/report-actions';
import { Badge, EmptyState, linkClass, Notice, Num, PageHeader, Pager, QUESTION_STATUS, Row, Table, Tabs } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { fmtDateTime, pageParam, strParam } from '@/lib/admin/format';
import { blockLabel, REPORT_REASON } from '@/lib/admin/labels';
import { PAGE_SIZE, reportsPageSchema } from '@/lib/admin/schemas';
import { createClient } from '@/lib/supabase/server';

const STATUSES = ['open', 'resolved', 'rejected'] as const;

async function AdminReportsContent({ searchParams }: PageProps<'/admin/reports'>) {
  const sp = await searchParams;
  const page = pageParam(sp.page);
  const status = STATUSES.find((s) => s === strParam(sp.status)) ?? 'open';

  const supabase = await createClient();
  const [res, ...counts] = await Promise.all([
    supabase.rpc('admin_reports', { p_status: status, p_limit: PAGE_SIZE, p_offset: (page - 1) * PAGE_SIZE }),
    ...STATUSES.map((s) => supabase.rpc('admin_reports', { p_status: s, p_limit: 1, p_offset: 0 })),
  ]);
  if (res.error) throw new Error(`admin_reports: ${res.error.message}`);
  const data = reportsPageSchema.parse(res.data);
  const total = (i: number) => Number((counts[i]?.data as { total?: number } | null)?.total ?? 0);

  return (
    <>
      <PageHeader title="Savol xabarlari" description="Talabalar «Savolda xato bor» tugmasi bilan yuborgan xabarlar, savol bo'yicha guruhlangan." />
      <Notice tone="info" title="Nashr etilgan savol o'zgarmaydi">
        {REPORT_POLICY}
      </Notice>

      <Tabs
        items={[
          { label: 'Ochiq', href: '/admin/reports', active: status === 'open', count: total(0) },
          { label: 'Hal qilingan', href: '/admin/reports?status=resolved', active: status === 'resolved', count: total(1) },
          { label: 'Rad etilgan', href: '/admin/reports?status=rejected', active: status === 'rejected', count: total(2) },
        ]}
      />

      {data.rows.length === 0 ? (
        <EmptyState
          title={status === 'open' ? "Ochiq xabar yo'q" : 'Xabar yo‘q'}
          hint={status === 'open' ? "Talabalar imtihon tahlili, mashq yechimi yoki xatolar daftarida savol xatosi haqida xabar yuborganda shu yerda ko'rinadi." : undefined}
        />
      ) : (
        <Table
          columns={['Savol', "Bo'lim", 'Qayerda', { label: 'Xabar', right: true }, { label: 'Talaba', right: true }, 'Sabablar', 'Oxirgi izoh', 'Oxirgi xabar', ...(status === 'open' ? ['Amal'] : [])]}
          caption="Savol xabarlari"
        >
          {data.rows.map((r) => (
            <Row key={r.question_id} href={`/admin/questions/${r.question_id}`}>
              <td className="whitespace-nowrap">
                <Link href={`/admin/questions/${r.question_id}`} className={linkClass}>
                  {r.external_id ?? r.question_id.slice(0, 8)}
                </Link>
                {r.question_status !== 'published' && (
                  <span className="ml-1.5">
                    <Badge tone={QUESTION_STATUS[r.question_status]!.tone}>{QUESTION_STATUS[r.question_status]!.label}</Badge>
                  </span>
                )}
              </td>
              <td className="max-w-[170px] truncate">{blockLabel(r.block_id)}</td>
              <td className="text-[13px]">{r.pool === 'practice' ? <Badge tone="purple">mashq</Badge> : r.exams.length ? r.exams.join(', ') : '—'}</td>
              <Num>{r.reports}</Num>
              <Num>{r.users}</Num>
              <td className="text-[13px]">
                {Object.entries(r.reasons).map(([k, n]) => (
                  <span key={k} className="mr-2 whitespace-nowrap">
                    {REPORT_REASON[k] ?? k} <b>{n}</b>
                  </span>
                ))}
              </td>
              <td className="max-w-[240px] truncate text-[13px] text-muted" title={r.sample_note ?? undefined}>
                {r.sample_note ?? '—'}
              </td>
              <td className="whitespace-nowrap">{fmtDateTime(r.last_at)}</td>
              {status === 'open' && (
                <td>
                  <ReportActions questionId={r.question_id} />
                </td>
              )}
            </Row>
          ))}
        </Table>
      )}
      <Pager basePath="/admin/reports" params={{ status: status === 'open' ? undefined : status }} page={page} total={data.total} pageSize={PAGE_SIZE} />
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
