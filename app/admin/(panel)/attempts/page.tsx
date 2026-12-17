import Link from 'next/link';
import { Suspense } from 'react';
import { FilterForm } from '@/components/admin/filter-form';
import { ICONS } from '@/components/admin/icons';
import { AttemptStatusBadge, Avatar, Badge, DetailRows, EmptyState, LetterTile, LinkBtn, ListCard, MasterDetail, MoreFilters, PageHeader, Pager, PillSelect, Row, SearchBox, SidePanel, Table, Tabs } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { fmtDateTime, fmtMinutes, fmtScore, isDay, pageParam, showPhone, strParam, uuidLike } from '@/lib/admin/format';
import { levelLabel, SUBMIT_REASON } from '@/lib/admin/labels';
import { attemptsPageSchema, overviewSchema, PAGE_SIZE, type AttemptRow } from '@/lib/admin/schemas';
import { requireAdmin } from '@/lib/auth/admin';
import { isAdminLevel } from '@/lib/auth/roles';
import { createClient } from '@/lib/supabase/server';
import { isStuck } from '@/components/admin/attempts-table';

const spent = (a: AttemptRow): string => (a.submitted_at ? fmtMinutes(Math.round((Date.parse(a.submitted_at) - Date.parse(a.started_at)) / 60000)) : '—');

async function AdminAttemptsPageContent({ searchParams }: PageProps<'/admin/attempts'>) {
  const [sp, admin] = await Promise.all([searchParams, requireAdmin()]);
  const page = pageParam(sp.page);
  const exam = strParam(sp.exam);
  const examId = uuidLike(exam) ? exam : undefined;
  const status = strParam(sp.status);
  const st = status === 'submitted' || status === 'in_progress' ? status : undefined;
  const q = strParam(sp.q)?.slice(0, 60);
  const from = isDay(strParam(sp.from)) ? strParam(sp.from) : undefined;
  const to = isDay(strParam(sp.to)) ? strParam(sp.to) : undefined;
  const hideTest = strParam(sp.hide_test) === '1';
  const sel = strParam(sp.sel);

  const supabase = await createClient();
  const base = { p_exam: examId, p_search: q, p_from: from, p_to: to, p_hide_test: hideTest };
  const [res, ov, cAll, cSub, cRun] = await Promise.all([
    supabase.rpc('admin_attempts', { ...base, p_limit: PAGE_SIZE, p_offset: (page - 1) * PAGE_SIZE, p_status: st }),
    supabase.rpc('admin_overview'),
    supabase.rpc('admin_attempts', { ...base, p_limit: 1, p_offset: 0 }),
    supabase.rpc('admin_attempts', { ...base, p_limit: 1, p_offset: 0, p_status: 'submitted' }),
    supabase.rpc('admin_attempts', { ...base, p_limit: 1, p_offset: 0, p_status: 'in_progress' }),
  ]);
  for (const r of [res, ov, cAll, cSub, cRun]) if (r.error) throw new Error(`attempts: ${r.error.message}`);
  const data = attemptsPageSchema.parse(res.data);
  const exams = overviewSchema.parse(ov.data).exams;
  const total = (r: typeof cAll) => attemptsPageSchema.parse(r.data).total;

  const isAdmin = isAdminLevel(admin.role);
  const filters = { exam: examId, q, from, to, hide_test: hideTest ? '1' : undefined };
  const params = { ...filters, status: st };
  const hasFilters = !!(examId || q || from || to || hideTest);
  const moreCount = (from ? 1 : 0) + (to ? 1 : 0) + (hideTest ? 1 : 0);
  const tab = (s?: string) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...filters, status: s })) if (v) qs.set(k, String(v));
    return qs.size ? `/admin/attempts?${qs}` : '/admin/attempts';
  };
  const exportQs = new URLSearchParams(Object.entries(params).filter(([, v]) => !!v) as [string, string][]).toString();

  // Yon panel: ?sel=<id> (yo'q bo'lsa birinchi qator, sel=none bo'lsa yopiq)
  const selected = sel === 'none' ? undefined : (data.rows.find((r) => r.id === sel) ?? data.rows[0]);
  const rowHref = (id: string) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...params, page: page > 1 ? String(page) : undefined, sel: id })) if (v) qs.set(k, String(v));
    return `/admin/attempts?${qs}`;
  };
  const closeHref = (() => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...params, page: page > 1 ? String(page) : undefined, sel: 'none' })) if (v) qs.set(k, String(v));
    return `/admin/attempts?${qs}`;
  })();

  const list = (
    <ListCard>
      <Tabs
        items={[
          { label: 'Barchasi', href: tab(), active: !st, count: total(cAll) },
          { label: 'Topshirilgan', href: tab('submitted'), active: st === 'submitted', count: total(cSub) },
          { label: 'Jarayonda', href: tab('in_progress'), active: st === 'in_progress', count: total(cRun) },
        ]}
      />
      <FilterForm basePath="/admin/attempts" keep={{ status: st }} clearHref={tab(st)} hasActive={hasFilters}>
        <SearchBox value={q} placeholder="Ishtirokchi yoki telefon" />
        <PillSelect name="exam" value={examId} label="Barcha variantlar" options={exams.map((e) => ({ value: e.id, label: e.code ? `Variant ${e.code}` : e.title }))} />
        <MoreFilters count={moreCount}>
          <label className="flex flex-col gap-1 text-[13px] font-bold text-muted">
            Dan
            <input type="date" name="from" defaultValue={from ?? ''} className="h-10 rounded-lg border border-line-strong px-2.5 text-[14px] font-medium text-ink" />
          </label>
          <label className="flex flex-col gap-1 text-[13px] font-bold text-muted">
            Gacha
            <input type="date" name="to" defaultValue={to ?? ''} className="h-10 rounded-lg border border-line-strong px-2.5 text-[14px] font-medium text-ink" />
          </label>
          <label className="flex items-center gap-2 text-[14px] font-semibold text-ink">
            <input type="checkbox" name="hide_test" value="1" defaultChecked={hideTest} className="size-4 accent-accent" />
            Test hisoblarsiz
          </label>
        </MoreFilters>
      </FilterForm>

      {data.rows.length === 0 ? (
        <div className="p-6">
          {hasFilters || st ? (
            <EmptyState title="Filtrga mos urinish topilmadi" hint="Filtrlarni yumshating yoki tozalang." action={<LinkBtn href="/admin/attempts">Filtrlarni tozalash</LinkBtn>} />
          ) : (
            <EmptyState title="Hali urinish yo'q" hint="Variant nashr qilingach, o'quvchilar imtihon boshlaydi va natijalar shu yerda ko'rinadi." action={<LinkBtn href="/admin/exams">Imtihonlar</LinkBtn>} />
          )}
        </div>
      ) : (
        <Table bare caption="Urinishlar" columns={['Ishtirokchi', 'Variant', 'Holat', { label: 'Ball / 75', right: true }, 'Daraja', 'Boshlanish']}>
          {data.rows.map((a) => {
            const stuck = isStuck(a);
            return (
              <Row key={a.id} href={rowHref(a.id)} selected={selected?.id === a.id} keepScroll tone={stuck ? 'warn' : undefined}>
                <td>
                  <span className="flex items-center gap-3">
                    <Avatar name={a.name || '?'} size={36} />
                    <span className="flex flex-col leading-5">
                      <b className="text-[14.5px] font-bold">
                        {a.name || '—'}
                        {a.is_tester && (
                          <span className="ml-1.5 align-middle">
                            <Badge>test</Badge>
                          </span>
                        )}
                      </b>
                      <span className="text-[12.5px] font-medium text-muted">{a.grade ? `${a.grade}-sinf` : '—'}</span>
                    </span>
                  </span>
                </td>
                <td>
                  <LetterTile code={a.exam_code ?? a.exam_title} size={30} />
                </td>
                <td className="whitespace-nowrap">
                  <AttemptStatusBadge status={a.status} />
                  {stuck && (
                    <span className="ml-1.5">
                      <Badge tone="red">qotib qolgan</Badge>
                    </span>
                  )}
                </td>
                <td className="text-right font-bold tabular-nums">{fmtScore(a.scaled_score)}</td>
                <td className="font-bold">{a.level ? levelLabel(a.level) : '—'}</td>
                <td className="whitespace-nowrap text-ink-soft">{fmtDateTime(a.started_at)}</td>
              </Row>
            );
          })}
        </Table>
      )}
      <Pager basePath="/admin/attempts" params={params} page={page} total={data.total} pageSize={PAGE_SIZE} noun="urinish" />
    </ListCard>
  );

  const panel = selected ? (
    <SidePanel title="Urinish tafsiloti" closeHref={closeHref}>
      <div className="flex items-center gap-3">
        <Avatar name={selected.name || '?'} size={48} />
        <div className="flex min-w-0 flex-col leading-5">
          <Link href={`/admin/participants/${selected.user_id}`} className="truncate text-[17px] font-bold hover:text-accent hover:underline">
            {selected.name || '—'}
          </Link>
          <span className="text-[13.5px] font-medium text-muted">
            {selected.grade ? `${selected.grade}-sinf · ` : ''}Variant {selected.exam_code ?? selected.exam_title}
          </span>
        </div>
      </div>
      <div className="rounded-2xl bg-accent-soft p-4">
        <p className="text-[13px] font-bold text-muted">Taxminiy ball</p>
        <div className="mt-1 flex items-end justify-between gap-3">
          <p className="font-heading text-[30px] leading-9 font-semibold text-accent">
            {fmtScore(selected.scaled_score)} <span className="text-[16px] font-semibold text-muted">/ 75</span>
          </p>
          {selected.level && <span className="rounded-lg bg-white px-2.5 py-1 text-[13px] font-extrabold text-accent">{levelLabel(selected.level)} daraja</span>}
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white" aria-hidden>
          <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, ((selected.scaled_score ?? 0) / 75) * 100)}%` }} />
        </div>
      </div>
      <DetailRows
        items={[
          { label: 'Holat', value: <AttemptStatusBadge status={selected.status} /> },
          { label: 'Boshlangan', value: fmtDateTime(selected.started_at) },
          { label: 'Topshirilgan', value: fmtDateTime(selected.submitted_at) },
          { label: 'Sarflangan vaqt', value: spent(selected) },
          { label: 'Xom ball', value: selected.raw_score === null ? '—' : `${fmtScore(selected.raw_score)} / ${fmtScore(selected.max_raw)}` },
          { label: 'Tab almashtirish', value: <span className={selected.tab_switches > 5 ? 'text-danger' : ''}>{selected.tab_switches} marta</span> },
          { label: 'Topshirish usuli', value: selected.submit_reason ? SUBMIT_REASON[selected.submit_reason] : '—' },
          { label: 'Telefon', value: <span className="whitespace-nowrap">{showPhone(selected.phone, isAdmin)}</span> },
        ]}
      />
      <Link href={`/admin/attempts/${selected.id}`} className="inline-flex items-center gap-1.5 text-[15px] font-bold text-accent hover:underline">
        Javoblar tahlili <ICONS.arrow width={16} height={16} />
      </Link>
    </SidePanel>
  ) : undefined;

  return (
    <>
      <PageHeader title="Natijalar" description="Barcha urinishlar. Qatorni tanlang: yon panelda tafsilot, «Javoblar tahlili» da savolma-savol.">
        {isAdmin && (
          <LinkBtn href={`/admin/attempts/export${exportQs ? `?${exportQs}` : ''}`} download>
            <ICONS.download width={16} height={16} /> CSV{total(cAll) > 0 ? ` (${hasFilters || st ? data.total : total(cAll)} qator${hasFilters || st ? ', joriy filtr bilan' : ''})` : ''}
          </LinkBtn>
        )}
      </PageHeader>
      <MasterDetail list={list} panel={panel} />
    </>
  );
}

// Kontent URL ma'lumotiga (params/searchParams) bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function AdminAttemptsPage(props: Parameters<typeof AdminAttemptsPageContent>[0]) {
  return (
    <Suspense fallback={<BlockSkeleton />}>
      <AdminAttemptsPageContent {...props} />
    </Suspense>
  );
}
