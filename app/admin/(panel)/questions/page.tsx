import Link from 'next/link';
import { Suspense } from 'react';
import { Badge, FilterBar, InputField, linkClass, Pager, PageHeader, QUESTION_STATUS, Row, SelectField, Table, Tabs } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { BLOCK_CODES } from '@/config/topics';
import { PAGE_SIZE } from '@/lib/admin/schemas';
import { first, pageParam, strParam } from '@/lib/admin/format';
import { BLOCK_LABEL, TYPE_LABEL } from '@/lib/admin/labels';
import { createClient } from '@/lib/supabase/server';

const TYPES = ['y1', 'y2', 'o'] as const;
const STATUSES = ['draft', 'review', 'published', 'archived'] as const;
const LEVELS = ['L1', 'L2', 'L3'] as const;
const POOLS = ['exam', 'practice'] as const;
const SORTS = { id: 'external_id', type: 'type', block: 'block_id', topic: 'primary_topic_id', level: 'difficulty', status: 'status', created: 'created_at' } as const;

const oneOf = <T extends string>(list: readonly T[], v: string | undefined): T | undefined => list.find((x) => x === v);

async function AdminQuestionsPageContent({ searchParams }: PageProps<'/admin/questions'>) {
  const sp = await searchParams;
  const page = pageParam(sp.page);
  const block = oneOf(BLOCK_CODES, strParam(sp.block));
  const type = oneOf(TYPES, strParam(sp.type));
  const status = oneOf(STATUSES, strParam(sp.status));
  const level = oneOf(LEVELS, strParam(sp.level));
  const pool = oneOf(POOLS, strParam(sp.pool));
  const topic = Number.isInteger(Number(strParam(sp.topic))) ? Number(strParam(sp.topic)) : undefined;
  const q = strParam(sp.q)?.slice(0, 60);
  const sortKey = oneOf(Object.keys(SORTS) as (keyof typeof SORTS)[], strParam(sp.sort));
  const dir = strParam(sp.dir) === 'desc' ? 'desc' : 'asc';

  const supabase = await createClient();
  let query = supabase
    .from('questions')
    .select('id, external_id, type, block_id, primary_topic_id, difficulty, status, pool, stem_md, created_at, i18n, exam_items(position, exams(code, title))', { count: 'exact' })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  query = sortKey
    ? query.order(SORTS[sortKey], { ascending: dir === 'asc', nullsFirst: false }).order('external_id', { ascending: true, nullsFirst: false })
    : query.order('external_id', { ascending: true, nullsFirst: false }).order('created_at', { ascending: false });

  if (block) query = query.eq('block_id', BLOCK_CODES.indexOf(block) + 1);
  if (type) query = query.eq('type', type);
  if (status) query = query.eq('status', status);
  if (level) query = query.eq('difficulty', level);
  if (pool) query = query.eq('pool', pool);
  if (topic !== undefined) query = query.eq('primary_topic_id', topic);
  if (q) {
    const safe = q.replace(/[%_,()*\\]/g, '');
    if (safe) query = query.or(`external_id.ilike.%${safe}%,stem_md.ilike.%${safe}%`);
  }

  const [{ data, count, error }, examCount, practiceCount] = await Promise.all([
    query,
    supabase.from('questions').select('id', { count: 'exact', head: true }).eq('pool', 'exam'),
    supabase.from('questions').select('id', { count: 'exact', head: true }).eq('pool', 'practice'),
  ]);
  if (error) throw new Error(`questions: ${error.message}`);

  const params = { block, type, status, level, pool, topic: topic === undefined ? undefined : String(topic), q, sort: sortKey, dir: sortKey ? dir : undefined };
  const tabHref = (p?: string) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...params, pool: p })) if (v && k !== 'page') qs.set(k, String(v));
    const s = qs.toString();
    return s ? `/admin/questions?${s}` : '/admin/questions';
  };
  const active = [
    block && { label: "Bo'lim", value: BLOCK_LABEL[block] },
    type && { label: 'Tur', value: TYPE_LABEL[type] },
    level && { label: 'Qiyinlik', value: level },
    status && { label: 'Holat', value: QUESTION_STATUS[status]!.label },
    topic !== undefined && { label: 'Mavzu', value: String(topic) },
    q && { label: 'Qidiruv', value: q },
  ].filter((x): x is { label: string; value: string } => !!x);

  return (
    <>
      <PageHeader title="Savollar banki" description="Mock variantlar savollari («Mock») va mashq zaxirasi («Mashq») alohida. Savolni bosing: talaba ko'rinishi, kalit, yechim, haqiqiy natijalar va xabarlar." />

      <Tabs
        items={[
          { label: 'Hammasi', href: tabHref(undefined), active: !pool, count: (examCount.count ?? 0) + (practiceCount.count ?? 0) },
          { label: 'Mock', href: tabHref('exam'), active: pool === 'exam', count: examCount.count ?? 0 },
          { label: 'Mashq', href: tabHref('practice'), active: pool === 'practice', count: practiceCount.count ?? 0 },
        ]}
      />

      <FilterBar basePath="/admin/questions" active={active}>
        {pool && <input type="hidden" name="pool" value={pool} />}
        <SelectField label="Bo'lim" name="block" value={block} options={BLOCK_CODES.map((b) => ({ value: b, label: BLOCK_LABEL[b] }))} />
        <SelectField label="Tur" name="type" value={type} options={TYPES.map((t) => ({ value: t, label: TYPE_LABEL[t] }))} />
        <SelectField label="Qiyinlik" name="level" value={level} options={LEVELS.map((l) => ({ value: l, label: l }))} />
        <SelectField label="Holat" name="status" value={status} options={STATUSES.map((s) => ({ value: s, label: QUESTION_STATUS[s]!.label }))} />
        <InputField label="Mavzu №" name="topic" value={params.topic} placeholder="1–121" className="w-24" />
        <InputField label="ID yoki matn" name="q" value={q} placeholder="gen-A-07 yoki “progressiya”" type="search" className="w-56" />
      </FilterBar>

      <Pager basePath="/admin/questions" params={params} page={page} total={count ?? 0} pageSize={PAGE_SIZE} />
      <Table
        columns={[
          { label: 'ID', sortKey: 'id' },
          'Matn',
          { label: 'Tur', sortKey: 'type' },
          { label: "Bo'lim", sortKey: 'block' },
          { label: 'Mavzu', sortKey: 'topic', right: true },
          { label: 'Qiyinlik', sortKey: 'level' },
          { label: 'Holat', sortKey: 'status' },
          'Mockda',
          'Tillar',
        ]}
        sort={{ basePath: '/admin/questions', params, current: sortKey, dir }}
        empty={(data ?? []).length === 0 ? 'Savol topilmadi: filtrlarni tozalab ko‘ring' : undefined}
        caption="Savollar"
      >
        {(data ?? []).map((row) => {
          const langs = ['uz', ...Object.keys((row.i18n ?? {}) as Record<string, unknown>)];
          const exams = (row.exam_items ?? []).map((i) => first(i.exams)).filter((e): e is { code: string | null; title: string } => !!e);
          return (
            <Row key={row.id} href={`/admin/questions/${row.id}`}>
              <td className="whitespace-nowrap">
                <Link href={`/admin/questions/${row.id}`} className={linkClass}>
                  {row.external_id ?? row.id.slice(0, 8)}
                </Link>
              </td>
              <td className="max-w-[300px] truncate text-muted" title={row.stem_md}>
                {row.stem_md.replace(/\s+/g, ' ').slice(0, 90)}
              </td>
              <td>{row.type.toUpperCase()}</td>
              <td className="max-w-[170px] truncate" title={BLOCK_LABEL[BLOCK_CODES[row.block_id - 1]!]}>
                {BLOCK_LABEL[BLOCK_CODES[row.block_id - 1]!] ?? row.block_id}
              </td>
              <td className="text-right tabular-nums">{row.primary_topic_id}</td>
              <td>{row.difficulty}</td>
              <td>
                <Badge tone={QUESTION_STATUS[row.status]!.tone}>{QUESTION_STATUS[row.status]!.label}</Badge>
                {row.pool === 'practice' && (
                  <span className="ml-1.5">
                    <Badge tone="purple">mashq</Badge>
                  </span>
                )}
              </td>
              <td className="text-[13px] whitespace-nowrap">{exams.length ? exams.map((e) => e.code ?? e.title).join(', ') : <span className="text-muted">—</span>}</td>
              <td className="text-[13px] whitespace-nowrap text-muted">{langs.join(' · ')}</td>
            </Row>
          );
        })}
      </Table>
      <Pager basePath="/admin/questions" params={params} page={page} total={count ?? 0} pageSize={PAGE_SIZE} />
    </>
  );
}

// Kontent URL ma'lumotiga (params/searchParams) bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function AdminQuestionsPage(props: Parameters<typeof AdminQuestionsPageContent>[0]) {
  return (
    <Suspense fallback={<BlockSkeleton />}>
      <AdminQuestionsPageContent {...props} />
    </Suspense>
  );
}
