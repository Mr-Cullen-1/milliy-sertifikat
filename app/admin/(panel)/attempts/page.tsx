import { Suspense } from 'react';
import { AttemptsTable } from '@/components/admin/attempts-table';
import { FilterBar, InputField, LinkBtn, Pager, PageHeader, SelectField } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { isDay, pageParam, strParam, uuidLike } from '@/lib/admin/format';
import { attemptsPageSchema, overviewSchema, PAGE_SIZE } from '@/lib/admin/schemas';
import { requireAdmin } from '@/lib/auth/admin';
import { createClient } from '@/lib/supabase/server';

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

  const supabase = await createClient();
  const [res, ov] = await Promise.all([
    supabase.rpc('admin_attempts', { p_limit: PAGE_SIZE, p_offset: (page - 1) * PAGE_SIZE, p_exam: examId, p_status: st, p_search: q, p_from: from, p_to: to, p_hide_test: hideTest }),
    supabase.rpc('admin_overview'),
  ]);
  if (res.error) throw new Error(`admin_attempts: ${res.error.message}`);
  if (ov.error) throw new Error(`admin_overview: ${ov.error.message}`);
  const data = attemptsPageSchema.parse(res.data);
  const exams = overviewSchema.parse(ov.data).exams;

  const params = { exam: examId, status: st, q, from, to, hide_test: hideTest ? '1' : undefined };
  const active = [
    examId && { label: 'Variant', value: exams.find((e) => e.id === examId)?.code ?? exams.find((e) => e.id === examId)?.title ?? examId.slice(0, 8) },
    st && { label: 'Holat', value: st === 'submitted' ? 'Topshirgan' : 'Jarayonda' },
    q && { label: 'Qidiruv', value: q },
    from && { label: 'Dan', value: from },
    to && { label: 'Gacha', value: to },
    hideTest && { label: 'Test hisoblar', value: 'yashirilgan' },
  ].filter((x): x is { label: string; value: string } => !!x);
  const exportQs = new URLSearchParams(Object.entries(params).filter(([, v]) => !!v) as [string, string][]).toString();

  return (
    <>
      <PageHeader title="Natijalar (urinishlar)" description="Barcha urinishlar. Qatorni bosing: savolma-savol javoblar, vaqt va kalit ko'rinadi.">
        {admin.role === 'admin' && (
          <LinkBtn href={`/admin/attempts/export${exportQs ? `?${exportQs}` : ''}`} download>
            CSV yuklab olish{data.total > 0 ? ` (${data.total} qator${active.length ? ", joriy filtr bilan" : ""})` : ''}
          </LinkBtn>
        )}
      </PageHeader>

      <FilterBar basePath="/admin/attempts" active={active}>
        <SelectField label="Variant" name="exam" value={examId} options={exams.map((e) => ({ value: e.id, label: e.code ?? e.title }))} />
        <SelectField
          label="Holat"
          name="status"
          value={st}
          options={[
            { value: 'submitted', label: 'Topshirgan' },
            { value: 'in_progress', label: 'Jarayonda' },
          ]}
        />
        <InputField label="Ism yoki telefon" name="q" value={q} type="search" className="w-48" />
        <InputField label="Dan" name="from" value={from} type="date" />
        <InputField label="Gacha" name="to" value={to} type="date" />
        <label className="flex h-9 items-center gap-2 text-[14px] font-semibold text-ink">
          <input type="checkbox" name="hide_test" value="1" defaultChecked={hideTest} className="size-4 accent-accent" />
          Test hisoblarsiz
        </label>
      </FilterBar>

      <Pager basePath="/admin/attempts" params={params} page={page} total={data.total} pageSize={PAGE_SIZE} />
      <AttemptsTable isAdmin={admin.role === 'admin'} rows={data.rows} empty="Urinish topilmadi: filtrlarni tozalab ko‘ring" />
      <Pager basePath="/admin/attempts" params={params} page={page} total={data.total} pageSize={PAGE_SIZE} />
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
