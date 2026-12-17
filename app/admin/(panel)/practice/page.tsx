import Link from 'next/link';
import { Suspense } from 'react';
import { FilterForm } from '@/components/admin/filter-form';
import { ICONS } from '@/components/admin/icons';
import { Card, EmptyState, InfoBar, LinkBtn, ListCard, PageHeader, Pager, PillSelect, Row, StatStrip, Table } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { BLOCK_CODES } from '@/config/topics';
import { fmtInt, pageParam, pct, strParam } from '@/lib/admin/format';
import { BLOCK_LABEL, blockLabel } from '@/lib/admin/labels';
import { PAGE_SIZE, practiceOverviewSchema } from '@/lib/admin/schemas';
import { createClient } from '@/lib/supabase/server';

async function AdminPracticeContent({ searchParams }: PageProps<'/admin/practice'>) {
  const sp = await searchParams;
  const page = pageParam(sp.page);
  const block = BLOCK_CODES.find((b) => b === strParam(sp.block));
  const supabase = await createClient();
  const res = await supabase.rpc('admin_practice_overview');
  if (res.error) throw new Error(`admin_practice_overview: ${res.error.message}`);
  const o = practiceOverviewSchema.parse(res.data);

  const rate = pct(o.answers.correct, o.answers.answered);
  const blockId = block ? BLOCK_CODES.indexOf(block) + 1 : undefined;
  const hard = o.hardest.filter((h) => !blockId || h.block_id === blockId);
  const rows = hard.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <>
      <PageHeader title="Mashqlar tahlili" description="Mashq zaxirasi va o'quvchilarning mashq natijalari. Faqat haqiqiy ishtirokchilar.">
        <LinkBtn href="/admin/questions?pool=practice">
          <ICONS.bank width={16} height={16} /> Mashqlar savollari
        </LinkBtn>
      </PageHeader>

      {o.pool.total === 0 ? (
        <EmptyState title="Mashq zaxirasi bo'sh" hint="Mashq savollari `pool: practice` bilan yuklanadi (docs/import-practice-format.md)." action={<LinkBtn href="/admin/import">JSON import</LinkBtn>} />
      ) : (
        <>
          <StatStrip
            items={[
              { label: 'Bankdagi savollar', value: fmtInt(o.pool.published), hint: o.pool.other ? `nashr etilmagan: ${o.pool.other}` : 'hammasi nashr etilgan' },
              { label: "Mashg'ulotlar", value: fmtInt(o.sessions.total), hint: `yakunlangan ${o.sessions.submitted} · 7 kunda ${o.sessions.last7}` },
              { label: "To'g'ri javoblar", value: rate === null ? '—' : rate, unit: rate === null ? undefined : '%', hint: `${fmtInt(o.answers.answered)} ta javob` },
              { label: 'Hali ishlanmagan', value: fmtInt(o.unseen), unit: 'ta savol' },
            ]}
          />

          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <Card title="To'g'ri javoblar ulushi" description="Bo'limlar bo'yicha: to'q sariq — past natija (50% dan kam).">
              <ul className="flex flex-col gap-3.5">
                {o.blocks.map((b) => {
                  const v = pct(b.correct, b.answered);
                  return (
                    <li key={b.block_id} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-3 text-[14px] font-bold">
                        <span className="truncate">{blockLabel(b.block_id)}</span>
                        <span className="tabular-nums">{v === null ? '—' : `${v}%`}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-track" role="img" aria-label={`${blockLabel(b.block_id)}: ${v === null ? "ma'lumot yo'q" : `${v}%`}`}>
                        {v !== null && <div className={`h-full rounded-full ${v < 50 ? 'bg-brand' : 'bg-accent'}`} style={{ width: `${v}%` }} />}
                      </div>
                    </li>
                  );
                })}
              </ul>
              <InfoBar tone="info">Hali ishlanmagan {fmtInt(o.unseen)} ta savol qiyinlik hisobiga kiritilmagan.</InfoBar>
            </Card>

            <ListCard>
              <div className="flex items-center justify-between gap-3 px-5 pt-5">
                <h2 className="font-heading text-[18px] font-semibold">Eng ko&apos;p xato qilingan savollar</h2>
              </div>
              <FilterForm basePath="/admin/practice" clearHref="/admin/practice" hasActive={!!block}>
                <PillSelect name="block" value={block} label="Bo'lim" options={BLOCK_CODES.map((b) => ({ value: b, label: BLOCK_LABEL[b] }))} />
              </FilterForm>
              {rows.length === 0 ? (
                <div className="p-6">
                  <EmptyState title="Hali yetarli javob yo'q" hint="Savol ro'yxatga tushishi uchun kamida 5 ta javob kerak." />
                </div>
              ) : (
                <Table bare caption="Eng ko'p xato qilingan savollar" columns={['Savol ID', "Bo'lim", { label: 'Javoblar', right: true }, "To'g'ri", { label: '', className: 'w-10' }]}>
                  {rows.map((h) => {
                    const v = pct(h.correct, h.answered) ?? 0;
                    return (
                      <Row key={h.question_id} href={`/admin/questions/${h.question_id}`}>
                        <td className="font-bold whitespace-nowrap">
                          <Link href={`/admin/questions/${h.question_id}`} className="hover:text-accent hover:underline">
                            {h.external_id ?? h.question_id.slice(0, 8)}
                          </Link>
                        </td>
                        <td className="max-w-[170px] truncate text-ink-soft">{blockLabel(h.block_id)}</td>
                        <td className="text-right tabular-nums">{h.answered}</td>
                        <td>
                          <span className="flex min-w-[120px] items-center gap-2.5">
                            <span className="h-2 flex-1 overflow-hidden rounded-full bg-track" aria-hidden>
                              <span className={`block h-full rounded-full ${v < 50 ? 'bg-brand' : 'bg-accent'}`} style={{ width: `${v}%` }} />
                            </span>
                            <b className="w-10 text-right text-[13.5px] tabular-nums">{v}%</b>
                          </span>
                        </td>
                        <td className="text-faint">
                          <ICONS.chevron width={18} height={18} />
                        </td>
                      </Row>
                    );
                  })}
                </Table>
              )}
              <Pager basePath="/admin/practice" params={{ block }} page={page} total={hard.length} pageSize={PAGE_SIZE} noun="savol" />
            </ListCard>
          </div>
        </>
      )}
    </>
  );
}

// Kontent bazaga bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function AdminPracticePage(props: Parameters<typeof AdminPracticeContent>[0]) {
  return (
    <Suspense fallback={<BlockSkeleton />}>
      <AdminPracticeContent {...props} />
    </Suspense>
  );
}
