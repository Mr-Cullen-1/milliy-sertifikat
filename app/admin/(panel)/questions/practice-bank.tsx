import Link from 'next/link';
import { FilterForm } from '@/components/admin/filter-form';
import { ICONS, type IconName } from '@/components/admin/icons';
import { Badge, DifficultyBadge, EmptyState, LangDots, LinkBtn, ListCard, PageHeader, Pager, PillSelect, QUESTION_STATUS, Row, SearchBox, Table, type Tone } from '@/components/admin/ui';
import { BLOCK_CODES, TOPIC_RANGES, type BlockCode } from '@/config/topics';
import { pageParam, strParam } from '@/lib/admin/format';
import { BLOCK_LABEL } from '@/lib/admin/labels';
import { availableLangs } from '@/lib/admin/question';
import { PAGE_SIZE } from '@/lib/admin/schemas';
import { loadTopics } from '@/lib/admin/topics';
import { createClient } from '@/lib/supabase/server';

const BLOCK_ICON: Record<BlockCode, IconName> = { sonlar: 'bank', algebra: 'chart', tenglama: 'exam', funksiyalar: 'signal', analiz: 'practice', geometriya: 'flag', toplam: 'award' };
const oneOf = <T extends string>(list: readonly T[], v: string | undefined): T | undefined => list.find((x) => x === v);

interface Row {
  primary_topic_id: number;
  difficulty: string;
  status: string;
}

/** Mashq zaxirasi (~1700 savol): serverning 1000 qator chegarasi sababli bo'laklab o'qiladi. */
async function loadPracticeRows(supabase: Awaited<ReturnType<typeof createClient>>): Promise<Row[]> {
  const out: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('questions').select('primary_topic_id, difficulty, status').eq('pool', 'practice').order('id').range(from, from + 999);
    if (error) throw new Error(`practice bank: ${error.message}`);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

const TOPIC_STATE: Record<string, { label: string; tone: Tone }> = {
  published: { label: 'Nashr qilingan', tone: 'green' },
  draft: { label: 'Qoralama', tone: 'orange' },
  empty: { label: 'Savol yo‘q', tone: 'gray' },
};

/** «Mashqlar savollari» (maket 13): chapda 7 bo'lim, o'ngda tanlangan bo'limning mavzulari; mavzu ochilsa uning savollari. */
export async function PracticeBank({ sp }: { sp: Record<string, string | string[] | undefined> }) {
  const supabase = await createClient();
  const topicParam = Number(strParam(sp.topic));
  if (Number.isInteger(topicParam) && topicParam > 0) return <TopicQuestions topicId={topicParam} sp={sp} />;

  const block = oneOf(BLOCK_CODES, strParam(sp.block)) ?? BLOCK_CODES[0];
  const stateFilter = oneOf(['published', 'draft', 'empty'] as const, strParam(sp.state));
  const q = strParam(sp.q)?.toLowerCase().slice(0, 60);
  const page = pageParam(sp.page);

  const [rows, topics] = await Promise.all([loadPracticeRows(supabase), loadTopics(supabase)]);
  const byTopic = new Map<number, { total: number; published: number; levels: Set<string> }>();
  for (const r of rows) {
    const t = byTopic.get(r.primary_topic_id) ?? { total: 0, published: 0, levels: new Set<string>() };
    t.total += 1;
    if (r.status === 'published') t.published += 1;
    t.levels.add(r.difficulty);
    byTopic.set(r.primary_topic_id, t);
  }

  const range = (b: BlockCode) => Array.from({ length: TOPIC_RANGES[b][1] - TOPIC_RANGES[b][0] + 1 }, (_, i) => TOPIC_RANGES[b][0] + i);
  const stateOf = (id: number) => {
    const t = byTopic.get(id);
    return !t || t.total === 0 ? 'empty' : t.published > 0 ? 'published' : 'draft';
  };
  const blockTopics = range(block).filter((id) => (!stateFilter || stateOf(id) === stateFilter) && (!q || `${id} ${topics.get(id)?.name ?? ''}`.toLowerCase().includes(q)));
  const pageRows = blockTopics.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const params = { pool: 'practice', block, state: stateFilter, q };
  const blockHref = (b: BlockCode) => `/admin/questions?pool=practice&block=${b}`;

  return (
    <>
      <PageHeader title="Mashqlar savollari" description="Mashq zaxirasi: bo'limlar va mavzular bo'yicha." crumbs={[{ label: 'Mashqlar', href: '/admin/practice' }, { label: 'Savollar' }]}>
        <LinkBtn href="/admin/import" variant="primary">
          <ICONS.upload width={18} height={18} /> Mashq yuklash
        </LinkBtn>
      </PageHeader>

      <div className="grid items-start gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        <section className="rounded-2xl border border-line bg-white p-3 shadow-[0_1px_2px_rgba(30,27,57,0.04)]">
          <h2 className="px-3 pt-2 pb-3 font-heading text-[18px] font-semibold">Bo&apos;limlar</h2>
          <ul className="flex flex-col gap-1">
            {BLOCK_CODES.map((b) => {
              const Icon = ICONS[BLOCK_ICON[b]];
              const active = b === block;
              return (
                <li key={b}>
                  <Link href={blockHref(b)} scroll={false} aria-current={active ? 'true' : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14.5px] font-bold transition ${active ? 'bg-accent-soft text-accent' : 'text-ink hover:bg-surface'}`}>
                    <Icon width={18} height={18} className="shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{BLOCK_LABEL[b]}</span>
                    <span className={`rounded-md px-1.5 text-[12.5px] leading-5 ${active ? 'bg-white text-accent' : 'bg-track text-muted'}`}>{range(b).length}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 flex items-center justify-between border-t border-line px-3 pt-3 pb-2 text-[14px] font-bold">
            <span className="text-muted">Jami mavzular</span>
            <span>{Object.values(TOPIC_RANGES).reduce((s, [a, z]) => s + z - a + 1, 0)}</span>
          </p>
        </section>

        <ListCard>
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <h2 className="font-heading text-[20px] font-semibold">{BLOCK_LABEL[block]}</h2>
            <span className="rounded-md bg-accent-soft px-2 py-0.5 text-[13px] font-bold text-accent">{range(block).length} ta mavzu</span>
          </div>
          <FilterForm basePath="/admin/questions" keep={{ pool: 'practice', block }} clearHref={blockHref(block)} hasActive={!!(q || stateFilter)}>
            <SearchBox value={q} placeholder="Mavzu nomi yoki raqami" />
            <PillSelect name="state" value={stateFilter} label="Barcha holatlar" options={Object.entries(TOPIC_STATE).map(([value, s]) => ({ value, label: s.label }))} />
          </FilterForm>
          {blockTopics.length === 0 ? (
            <div className="p-6">
              <EmptyState title="Mavzu topilmadi" hint="Qidiruv yoki holat filtrini o'zgartiring." action={<LinkBtn href={blockHref(block)}>Filtrlarni tozalash</LinkBtn>} />
            </div>
          ) : (
            <Table bare caption="Mavzular" columns={[{ label: '№', className: 'w-14' }, 'Mavzu', { label: 'Savollar', right: true }, 'Qiyinlik', 'Holat', { label: '', className: 'w-10' }]}>
              {pageRows.map((id) => {
                const t = byTopic.get(id);
                const st = TOPIC_STATE[stateOf(id)]!;
                return (
                  <Row key={id} href={`/admin/questions?pool=practice&block=${block}&topic=${id}`}>
                    <td className="font-bold text-muted tabular-nums">{id}</td>
                    <td className="max-w-[360px] truncate font-bold">{topics.get(id)?.name ?? `Mavzu ${id}`}</td>
                    <td className="text-right tabular-nums">{t?.total ?? 0} ta</td>
                    <td>
                      <span className="flex gap-1.5">
                        {(['L1', 'L2', 'L3'] as const).filter((l) => t?.levels.has(l)).map((l) => (
                          <DifficultyBadge key={l} level={l} />
                        ))}
                        {(!t || t.levels.size === 0) && <span className="text-muted">—</span>}
                      </span>
                    </td>
                    <td>
                      <Badge dot tone={st.tone}>
                        {st.label}
                      </Badge>
                    </td>
                    <td className="text-faint">
                      <ICONS.chevron width={18} height={18} />
                    </td>
                  </Row>
                );
              })}
            </Table>
          )}
          <Pager basePath="/admin/questions" params={params} page={page} total={blockTopics.length} pageSize={PAGE_SIZE} noun="mavzu" />
        </ListCard>
      </div>
    </>
  );
}

/** Bitta mavzuning mashq savollari (8 qatordan sahifalanadi). */
async function TopicQuestions({ topicId, sp }: { topicId: number; sp: Record<string, string | string[] | undefined> }) {
  const supabase = await createClient();
  const page = pageParam(sp.page);
  const [topics, res] = await Promise.all([
    loadTopics(supabase),
    supabase
      .from('questions')
      .select('id, external_id, type, difficulty, status, i18n', { count: 'exact' })
      .eq('pool', 'practice')
      .eq('primary_topic_id', topicId)
      .order('external_id', { ascending: true, nullsFirst: false })
      .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
  ]);
  if (res.error) throw new Error(`topic questions: ${res.error.message}`);
  const topic = topics.get(topicId);
  const block = strParam(sp.block);
  const back = `/admin/questions?pool=practice${block ? `&block=${block}` : ''}`;
  const rows = res.data ?? [];
  return (
    <>
      <PageHeader title={topic?.name ?? `Mavzu ${topicId}`} description={`Mavzu ${topicId} · mashq savollari`} crumbs={[{ label: 'Mashqlar', href: '/admin/practice' }, { label: 'Savollar', href: back }, { label: `Mavzu ${topicId}` }]}>
        <LinkBtn href={back}>Mavzular ro&apos;yxati</LinkBtn>
      </PageHeader>
      <ListCard>
        {rows.length === 0 ? (
          <div className="p-6">
            <EmptyState title="Bu mavzuda savol yo'q" hint="Mashq zaxirasiga JSON orqali yuklang." action={<LinkBtn href="/admin/import">JSON import</LinkBtn>} />
          </div>
        ) : (
          <Table bare caption="Mashq savollari" columns={['Savol ID', 'Tur', 'Qiyinlik', 'Holat', 'Tillar', { label: '', className: 'w-10' }]}>
            {rows.map((r) => (
              <Row key={r.id} href={`/admin/questions/${r.id}`}>
                <td className="font-bold whitespace-nowrap">{r.external_id ?? r.id.slice(0, 8)}</td>
                <td className="text-ink-soft">{r.type === 'y1' ? 'Y-1' : r.type === 'y2' ? 'Y-2' : 'O'}</td>
                <td>
                  <DifficultyBadge level={r.difficulty} />
                </td>
                <td>
                  <Badge dot tone={QUESTION_STATUS[r.status]!.tone}>
                    {QUESTION_STATUS[r.status]!.label}
                  </Badge>
                </td>
                <td>
                  <LangDots langs={availableLangs(r)} />
                </td>
                <td className="text-faint">
                  <ICONS.chevron width={18} height={18} />
                </td>
              </Row>
            ))}
          </Table>
        )}
        <Pager basePath="/admin/questions" params={{ pool: 'practice', block, topic: String(topicId) }} page={page} total={res.count ?? 0} pageSize={PAGE_SIZE} noun="savol" />
      </ListCard>
    </>
  );
}
