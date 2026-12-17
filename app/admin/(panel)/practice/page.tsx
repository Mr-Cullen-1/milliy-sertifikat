import Link from 'next/link';
import { Suspense } from 'react';
import { HBars } from '@/components/admin/charts';
import { Card, EmptyState, linkClass, LinkBtn, Notice, Num, PageHeader, Row, Stat, Table } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { fmtPct, pct } from '@/lib/admin/format';
import { blockLabel, PRACTICE_MODE } from '@/lib/admin/labels';
import { practiceOverviewSchema } from '@/lib/admin/schemas';
import { BLOCK_CODES } from '@/config/topics';
import { createClient } from '@/lib/supabase/server';

async function AdminPracticeContent() {
  const supabase = await createClient();
  const res = await supabase.rpc('admin_practice_overview');
  if (res.error) throw new Error(`admin_practice_overview: ${res.error.message}`);
  const o = practiceOverviewSchema.parse(res.data);

  const cell = (block: number, diff: 'L1' | 'L2' | 'L3') => o.matrix.find((m) => m.block_id === block && m.difficulty === diff)?.n ?? 0;
  const thin = (n: number) => n < 20;
  const noPool = o.pool.total === 0;

  return (
    <>
      <PageHeader title="Mashq" description="Mashq zaxirasi (mockka kirmaydigan savollar) va foydalanuvchilarning mashq natijalari. Faqat haqiqiy ishtirokchilar.">
        <LinkBtn href="/admin/questions?pool=practice">Mashq savollari</LinkBtn>
        <LinkBtn href="/admin/import" variant="primary">
          Savol yuklash
        </LinkBtn>
      </PageHeader>

      {noPool ? (
        <EmptyState title="Mashq zaxirasi bo'sh" hint="Mashq savollari `pool: practice` bilan yuklanadi (docs/import-practice-format.md)." action={<LinkBtn href="/admin/import">Yuklash sahifasi</LinkBtn>} />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Zaxiradagi savollar" value={o.pool.published} href="/admin/questions?pool=practice&status=published" hint={o.pool.other ? `nashr etilmagan: ${o.pool.other}` : 'hammasi nashr etilgan'} />
            <Stat label="Mashq sessiyalari" value={o.sessions.total} hint={`yakunlangan ${o.sessions.submitted} · 7 kunda ${o.sessions.last7}`} />
            <Stat label="To'g'ri javoblar" value={fmtPct(o.answers.correct, o.answers.answered)} hint={`${o.answers.answered} ta javob`} />
            <Stat label="Hali ko'rilmagan savollar" value={o.unseen} hint="hech kim javob bermagan" />
          </div>

          {Object.keys(o.sessions.by_mode).length > 0 && (
            <Card title="Rejimlar" description="Sessiyalar soni rejim bo'yicha.">
              <HBars
                rows={Object.entries(o.sessions.by_mode).map(([m, n]) => ({ label: PRACTICE_MODE[m] ?? m, value: n, max: Math.max(...Object.values(o.sessions.by_mode)), bg: 'bg-gold' }))}
              />
            </Card>
          )}

          <Card title="Zaxira: bo'lim va qiyinlik bo'yicha" description="Nashr etilgan mashq savollari. Qizil: 20 tadan kam (savollar tez takrorlanadi).">
            <Table columns={["Bo'lim", { label: 'L1', right: true }, { label: 'L2', right: true }, { label: 'L3', right: true }, { label: 'Jami', right: true }, { label: "To'g'ri", right: true }]} caption="Mashq zaxirasi">
              {o.blocks.map((b) => (
                <Row key={b.block_id} href={`/admin/questions?pool=practice&block=${BLOCK_CODES[b.block_id - 1]}`}>
                  <td className="font-bold">{blockLabel(b.block_id)}</td>
                  {(['L1', 'L2', 'L3'] as const).map((d) => (
                    <td key={d} className={`text-right tabular-nums ${thin(cell(b.block_id, d)) ? 'font-bold text-danger' : ''}`}>
                      {cell(b.block_id, d)}
                    </td>
                  ))}
                  <Num>{b.pool}</Num>
                  <Num>{b.answered ? `${fmtPct(b.correct, b.answered)} · ${b.answered}` : '—'}</Num>
                </Row>
              ))}
            </Table>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Mazmun elementlari" description="Rasmiy 21 element: zaxira hajmi va to'g'ri javoblar foizi.">
              <Table columns={['Element', { label: 'Zaxira', right: true }, { label: 'Javoblar', right: true }, { label: "To'g'ri", right: true }]} caption="Elementlar">
                {o.elements.map((e) => (
                  <Row key={e.code}>
                    <td>
                      <span className="font-bold">{e.code}</span> {e.name}
                    </td>
                    <td className={`text-right tabular-nums ${e.pool < 20 ? 'font-bold text-danger' : ''}`}>{e.pool}</td>
                    <Num>{e.answered}</Num>
                    <td className={`text-right tabular-nums ${e.answered >= 10 && (pct(e.correct, e.answered) ?? 100) < 40 ? 'font-bold text-danger' : ''}`}>{fmtPct(e.correct, e.answered)}</td>
                  </Row>
                ))}
              </Table>
            </Card>

            <Card title="Eng qiyin savollar" description="Kamida 5 ta javob; to'g'ri foiz o'sish tartibida. Juda past foiz kalit xatosi bo'lishi mumkin.">
              {o.hardest.length === 0 ? (
                <p className="text-[14px] font-medium text-muted">Hali yetarli javob yo&apos;q (kamida 5 ta kerak).</p>
              ) : (
                <Table columns={['Savol', "Bo'lim", 'Qiyinlik', { label: 'Javoblar', right: true }, { label: "To'g'ri", right: true }]} caption="Eng qiyin mashq savollari">
                  {o.hardest.map((h) => (
                    <Row key={h.question_id} href={`/admin/questions/${h.question_id}`}>
                      <td>
                        <Link href={`/admin/questions/${h.question_id}`} className={linkClass}>
                          {h.external_id ?? h.question_id.slice(0, 8)}
                        </Link>
                      </td>
                      <td className="max-w-[140px] truncate">{blockLabel(h.block_id)}</td>
                      <td>{h.difficulty}</td>
                      <Num>{h.answered}</Num>
                      <Num>{fmtPct(h.correct, h.answered)}</Num>
                    </Row>
                  ))}
                </Table>
              )}
            </Card>
          </div>

          <Notice tone="info">Mashq savollari darrov nashr etiladi va o&apos;zgarmaydi: xato topilsa savolni arxivlang va to&apos;g&apos;rilangan nusxasini yangi <code>external_id</code> bilan yuklang.</Notice>
        </>
      )}
    </>
  );
}

// Kontent bazaga bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function AdminPracticePage() {
  return (
    <Suspense fallback={<BlockSkeleton />}>
      <AdminPracticeContent />
    </Suspense>
  );
}
