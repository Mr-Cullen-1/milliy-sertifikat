import Link from 'next/link';
import { Suspense } from 'react';
import { FilterForm } from '@/components/admin/filter-form';
import { ICONS } from '@/components/admin/icons';
import { Badge, DifficultyBadge, EmptyState, LangDots, LinkBtn, ListCard, PageHeader, Pager, PillSelect, QUESTION_STATUS, Row, SearchBox, Table, Tabs } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { BLOCK_CODES } from '@/config/topics';
import { pageParam, strParam } from '@/lib/admin/format';
import { BLOCK_LABEL, TYPE_LABEL } from '@/lib/admin/labels';
import { availableLangs } from '@/lib/admin/question';
import { PAGE_SIZE } from '@/lib/admin/schemas';
import { loadTopics } from '@/lib/admin/topics';
import { createClient } from '@/lib/supabase/server';
import { PracticeBank } from './practice-bank';

const TYPES = ['y1', 'y2', 'o'] as const;
const STATUSES = ['published', 'draft', 'archived'] as const;
const LEVELS = ['L1', 'L2', 'L3'] as const;
const LANG_FILTER = ['ru', 'kaa', 'en'] as const;

const oneOf = <T extends string>(list: readonly T[], v: string | undefined): T | undefined => list.find((x) => x === v);

async function AdminQuestionsPageContent({ searchParams }: PageProps<'/admin/questions'>) {
  const sp = await searchParams;
  if (strParam(sp.pool) === 'practice') return <PracticeBank sp={sp} />;

  const page = pageParam(sp.page);
  const block = oneOf(BLOCK_CODES, strParam(sp.block));
  const type = oneOf(TYPES, strParam(sp.type));
  const status = oneOf(STATUSES, strParam(sp.status));
  const level = oneOf(LEVELS, strParam(sp.level));
  const lang = oneOf(LANG_FILTER, strParam(sp.lang));
  const q = strParam(sp.q)?.slice(0, 60);

  const supabase = await createClient();
  let query = supabase
    .from('questions')
    .select('id, external_id, type, block_id, primary_topic_id, difficulty, status, i18n', { count: 'exact' })
    .eq('pool', 'exam')
    .order('external_id', { ascending: true, nullsFirst: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (block) query = query.eq('block_id', BLOCK_CODES.indexOf(block) + 1);
  if (type) query = query.eq('type', type);
  if (status) query = query.eq('status', status);
  if (level) query = query.eq('difficulty', level);
  if (lang) query = query.not(`i18n->${lang}`, 'is', null);
  if (q) {
    const safe = q.replace(/[%_,()*\\]/g, '');
    if (safe) query = query.or(`external_id.ilike.%${safe}%,stem_md.ilike.%${safe}%`);
  }
  const countOf = (s?: (typeof STATUSES)[number]) => {
    const c = supabase.from('questions').select('id', { count: 'exact', head: true }).eq('pool', 'exam');
    return s ? c.eq('status', s) : c;
  };

  const [{ data, count, error }, total, published, draft, archived, topics] = await Promise.all([query, countOf(), countOf('published'), countOf('draft'), countOf('archived'), loadTopics(supabase)]);
  if (error) throw new Error(`questions: ${error.message}`);

  const filters = { block, type, level, lang, q };
  const hasFilters = !!(block || type || level || lang || q);
  const tabHref = (s?: string) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...filters, status: s })) if (v) qs.set(k, String(v));
    return qs.size ? `/admin/questions?${qs}` : '/admin/questions';
  };
  const params = { ...filters, status };
  const rows = data ?? [];

  return (
    <>
      <PageHeader title="Savollar banki" description="Imtihon variantlaridagi savollar. Mashq zaxirasi alohida: «Mashqlar».">
        <LinkBtn href="/admin/import" variant="primary">
          <ICONS.upload width={18} height={18} /> JSON import
        </LinkBtn>
      </PageHeader>

      <ListCard>
        <Tabs
          items={[
            { label: 'Barchasi', href: tabHref(), active: !status, count: total.count ?? 0 },
            { label: 'Nashr qilingan', href: tabHref('published'), active: status === 'published', count: published.count ?? 0 },
            { label: 'Qoralama', href: tabHref('draft'), active: status === 'draft', count: draft.count ?? 0 },
            { label: 'Arxiv', href: tabHref('archived'), active: status === 'archived', count: archived.count ?? 0 },
          ]}
        />
        <FilterForm basePath="/admin/questions" keep={{ status }} clearHref={status ? `/admin/questions?status=${status}` : '/admin/questions'} hasActive={hasFilters}>
          <SearchBox value={q} placeholder="ID yoki savol matni" />
          <PillSelect name="block" value={block} label="Bo'lim" options={BLOCK_CODES.map((b) => ({ value: b, label: BLOCK_LABEL[b] }))} />
          <PillSelect name="type" value={type} label="Tur" options={TYPES.map((t) => ({ value: t, label: TYPE_LABEL[t] }))} />
          <PillSelect name="level" value={level} label="Qiyinlik" options={LEVELS.map((l) => ({ value: l, label: l }))} />
          <PillSelect name="lang" value={lang} label="Til" options={LANG_FILTER.map((l) => ({ value: l, label: `${l.toUpperCase()} tarjimasi bor` }))} />
        </FilterForm>

        {rows.length === 0 ? (
          <div className="p-6">
            {(total.count ?? 0) === 0 ? (
              <EmptyState title="Savollar banki bo'sh" hint="Birinchi variantni JSON orqali yuklang." action={<LinkBtn href="/admin/import">JSON import</LinkBtn>} />
            ) : (
              <EmptyState title="Filtrga mos savol topilmadi" hint="Filtrlarni yumshating yoki tozalang." action={<LinkBtn href={status ? `/admin/questions?status=${status}` : '/admin/questions'}>Filtrlarni tozalash</LinkBtn>} />
            )}
          </div>
        ) : (
          <Table bare caption="Savollar" columns={['Savol ID', 'Mavzu va bo‘lim', 'Tur', 'Qiyinlik', 'Holat', 'Tillar', { label: '', className: 'w-10' }]}>
            {rows.map((row) => {
              const topic = topics.get(row.primary_topic_id);
              return (
                <Row key={row.id} href={`/admin/questions/${row.id}`}>
                  <td className="font-bold whitespace-nowrap">
                    <Link href={`/admin/questions/${row.id}`} className="text-ink hover:text-accent hover:underline">
                      {row.external_id ?? row.id.slice(0, 8)}
                    </Link>
                  </td>
                  <td className="max-w-[320px]">
                    <span className="flex flex-col leading-5">
                      <span className="truncate font-bold">{topic?.name ?? `Mavzu ${row.primary_topic_id}`}</span>
                      <span className="truncate text-[12.5px] font-medium text-muted">{BLOCK_LABEL[BLOCK_CODES[row.block_id - 1]!] ?? row.block_id}</span>
                    </span>
                  </td>
                  <td className="whitespace-nowrap text-ink-soft">{row.type === 'y1' ? 'Y-1' : row.type === 'y2' ? 'Y-2' : 'O'}</td>
                  <td>
                    <DifficultyBadge level={row.difficulty} />
                  </td>
                  <td>
                    <Badge dot tone={QUESTION_STATUS[row.status]!.tone}>
                      {QUESTION_STATUS[row.status]!.label}
                    </Badge>
                  </td>
                  <td>
                    <LangDots langs={availableLangs(row)} />
                  </td>
                  <td className="text-faint">
                    <ICONS.chevron width={18} height={18} />
                  </td>
                </Row>
              );
            })}
          </Table>
        )}
        <Pager basePath="/admin/questions" params={params} page={page} total={count ?? 0} pageSize={PAGE_SIZE} noun="savol" />
      </ListCard>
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
