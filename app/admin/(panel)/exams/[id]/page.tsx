import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Badge, Card, DifficultyBadge, EXAM_STATUS, linkClass, LinkBtn, Notice, Num, PageHeader, RateBar, Row, SegTabs, StatStrip, Table } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { first, fmtDateTime, fmtSeconds, pct, strParam, uuidLike } from '@/lib/admin/format';
import { blockLabel, SECTION_SHORT } from '@/lib/admin/labels';
import { examItemStatsSchema } from '@/lib/admin/schemas';
import { requireAdmin } from '@/lib/auth/admin';
import { isAdminLevel } from '@/lib/auth/roles';
import { createClient } from '@/lib/supabase/server';
import { ExamActions } from '../exam-actions';

/** Yo'riqnoma chegaralari (taxminiy): kutilgandan keskin farq qilsa savol tekshirilsin. */
const EXPECTED: Record<'L1' | 'L2' | 'L3', { min: number; max: number }> = { L1: { min: 45, max: 100 }, L2: { min: 20, max: 90 }, L3: { min: 0, max: 75 } };
const MIN_SAMPLE = 10;

async function AdminExamDetailContent({ params, searchParams }: PageProps<'/admin/exams/[id]'>) {
  const [{ id }, sp, admin] = await Promise.all([params, searchParams, requireAdmin()]);
  if (!uuidLike(id)) notFound();

  const supabase = await createClient();
  const [exam, items, statsRes] = await Promise.all([
    supabase.from('exams').select('id, title, code, status, published_at, created_at, exam_formats(duration_min)').eq('id', id).maybeSingle(),
    supabase
      .from('exam_items')
      .select('position, section, question_id, questions(external_id, block_id, primary_topic_id, difficulty, status, question_keys(question_id))')
      .eq('exam_id', id)
      .order('position'),
    supabase.rpc('admin_exam_item_stats', { p_exam: id }),
  ]);
  if (exam.error) throw new Error(`exams: ${exam.error.message}`);
  if (!exam.data) notFound();
  for (const r of [items, statsRes]) if (r.error) throw new Error(`exam detail: ${r.error.message}`);

  // Y-1 kaliti (to'g'ri variant harfi): "eng ko'p tanlangan javob kalitdan farq qiladimi" tekshiruvi uchun
  const { data: keys } = await supabase.from('question_keys').select('question_id, key_json').in('question_id', (items.data ?? []).map((i) => i.question_id));
  const correctOf = new Map((keys ?? []).map((k) => [k.question_id, (k.key_json as { correct?: string } | null)?.correct]));

  const stats = new Map(examItemStatsSchema.parse(statsRes.data).map((s) => [s.question_id, s]));
  const e = exam.data;
  const minutes = first(e.exam_formats)?.duration_min ?? 150;
  const st = EXAM_STATUS[e.status]!;
  const allRows = items.data ?? [];
  const typeParam = strParam(sp.type);
  const type = typeParam === 'y1' || typeParam === 'y2' || typeParam === 'o' ? typeParam : undefined;
  const rows = type ? allRows.filter((it) => it.section === type) : allRows;
  const submitted = Math.max(0, ...[...stats.values()].map((s) => s.submitted));

  const bySection = { y1: 0, y2: 0, o: 0 };
  let missingKeys = 0;
  let archivedQs = 0;
  for (const it of allRows) {
    bySection[it.section] += 1;
    const q = first(it.questions);
    if (!q || !first(q.question_keys)) missingKeys += 1;
    if (q?.status === 'archived') archivedQs += 1;
  }
  const checks = [
    { ok: allRows.length === 45, text: `Topshiriqlar soni: ${allRows.length} / 45` },
    { ok: bySection.y1 === 32 && bySection.y2 === 3 && bySection.o === 10, text: `Bo'limlar: Y-1 ${bySection.y1}/32 · Y-2 ${bySection.y2}/3 · O ${bySection.o}/10` },
    { ok: missingKeys === 0, text: missingKeys ? `${missingKeys} ta savolning kaliti yo'q` : 'Hamma savolning kaliti bor' },
    { ok: archivedQs === 0, text: archivedQs ? `${archivedQs} ta savol arxivlangan` : 'Arxivlangan savol yo\'q' },
  ];

  return (
    <>
      <PageHeader
        title={`${e.code ? `${e.code} · ` : ''}${e.title}`}
        description={`${e.published_at ? `${fmtDateTime(e.published_at)} da nashr qilingan` : 'Hali nashr qilinmagan'} · yaratilgan ${fmtDateTime(e.created_at)}`}
        crumbs={[{ label: 'Imtihonlar', href: '/admin/exams' }, { label: e.code ?? e.title }]}
      >
        <Badge dot tone={st.tone}>
          {st.label}
        </Badge>
        <LinkBtn href={`/admin/exams/${id}/preview`}>Talaba ko&apos;rinishida ko&apos;rish</LinkBtn>
        <LinkBtn href={`/admin/attempts?exam=${id}`}>Urinishlar</LinkBtn>
        {isAdminLevel(admin.role) && <ExamActions examId={id} status={e.status} size="md" />}
      </PageHeader>

      <StatStrip
        items={[
          { label: 'Topshiriqlar', value: allRows.length, unit: 'ta', hint: `Y-1 ${bySection.y1} · Y-2 ${bySection.y2} · O ${bySection.o}` },
          { label: 'Vaqt', value: minutes, unit: 'daqiqa' },
          { label: 'Topshirilgan urinishlar', value: submitted, hint: 'haqiqiy ishtirokchilar' },
          { label: 'Kalitlar', value: missingKeys ? `${missingKeys} ta yo'q` : 'hammasi bor', hint: archivedQs ? `${archivedQs} ta savol arxivlangan` : undefined },
        ]}
      />

      {e.status === 'draft' && (
        <Card title="Nashrga tayyorlik" description="Nashr paytida tizim shularni (va bo'limlar bo'yicha mavzu sonlarini) qayta tekshiradi.">
          <ul className="flex flex-col gap-1.5 text-[14px] font-semibold">
            {checks.map((c) => (
              <li key={c.text} className={`flex items-center gap-2 ${c.ok ? 'text-success-ink' : 'text-danger'}`}>
                <span aria-hidden>{c.ok ? '✓' : '✗'}</span>
                {c.text}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {e.status === 'archived' && (
        <Notice tone="info">Arxivlangan variantda yangi urinish boshlanmaydi; natijalar saqlanadi. «Qayta ochish» bilan yana ochish mumkin.</Notice>
      )}

      <Card
        title="Savollar bo'yicha natijalar"
        actions={
          <SegTabs
            label="Topshiriq turi"
            items={[
              { label: 'Barchasi', href: `/admin/exams/${id}`, active: !type, count: allRows.length },
              { label: 'Y-1', href: `/admin/exams/${id}?type=y1`, active: type === 'y1', count: bySection.y1 },
              { label: 'Y-2', href: `/admin/exams/${id}?type=y2`, active: type === 'y2', count: bySection.y2 },
              { label: 'O', href: `/admin/exams/${id}?type=o`, active: type === 'o', count: bySection.o },
            ]}
          />
        }
        description={
          <>
            Haqiqiy ishtirokchilar bo&apos;yicha (test akkauntlarsiz). <Badge tone="orange">tekshiring</Badge> belgisi: kamida {MIN_SAMPLE} ta javob bo&apos;lib, natija kutilgan qiyinlikdan keskin farq qilsa yoki ko&apos;pchilik kalitdan boshqa variantni tanlagan bo&apos;lsa. Chegaralar taxminiy.
          </>
        }
      >
        <Table
          columns={['#', 'Tur', "Bo'lim", 'Mavzu', 'Qiyinlik', 'ID', { label: 'Javob', right: true }, "To'g'ri javoblar", { label: "O'rt. vaqt", right: true }, 'Variantlar', 'Belgi']}
          caption="Variant topshiriqlari"
          empty={rows.length === 0 ? "Topshiriq yo'q" : undefined}
        >
          {rows.map((it) => {
            const q = first(it.questions);
            const s = stats.get(it.question_id);
            const answered = s?.answered ?? 0;
            const rate = s ? pct(s.correct, s.answered) : null;
            const correctKey = correctOf.get(it.question_id);
            const choices = s ? Object.entries(s.choices).sort((a, b) => b[1] - a[1]) : [];
            const topWrong = choices.find(([k]) => k !== correctKey);
            const flags: string[] = [];
            if (q && rate !== null && answered >= MIN_SAMPLE) {
              const exp = EXPECTED[q.difficulty];
              if (rate < exp.min) flags.push(`${q.difficulty} savol uchun juda past (${rate}%)`);
              if (rate > exp.max) flags.push(`${q.difficulty} savol uchun juda yuqori (${rate}%)`);
            }
            if (correctKey && topWrong && answered >= MIN_SAMPLE && topWrong[1] > (s!.choices[correctKey] ?? 0) * 1.5) {
              flags.push(`${topWrong[0]} varianti kalit (${correctKey}) dan ko'p tanlangan: kalitni tekshiring`);
            }
            return (
              <Row key={it.position} href={`/admin/questions/${it.question_id}`} tone={flags.length ? 'warn' : undefined}>
                <td className="font-extrabold">{it.position}</td>
                <td>{SECTION_SHORT[it.section]}</td>
                <td className="max-w-[200px] truncate" title={q ? blockLabel(q.block_id) : undefined}>
                  {q ? blockLabel(q.block_id) : '—'}
                </td>
                <td>{q?.primary_topic_id ?? '—'}</td>
                <td>
                  <DifficultyBadge level={q?.difficulty} />
                </td>
                <td>
                  <Link href={`/admin/questions/${it.question_id}`} className={linkClass}>
                    {q?.external_id ?? it.question_id.slice(0, 8)}
                  </Link>
                  {q && q.status !== 'published' && (
                    <span className="ml-1.5">
                      <Badge tone={q.status === 'archived' ? 'orange' : 'gray'}>{q.status === 'archived' ? 'arxiv' : 'qoralama'}</Badge>
                    </span>
                  )}
                </td>
                <Num>{answered}</Num>
                <td>
                  <RateBar value={rate} warn={flags.length > 0} />
                </td>
                <Num>{fmtSeconds(s?.avg_time)}</Num>
                <td className="text-[13px] whitespace-nowrap text-muted">
                  {choices.length === 0
                    ? '—'
                    : choices.map(([k, n]) => (
                        <span key={k} className={`mr-2 ${k === correctKey ? 'font-bold text-success-ink' : ''}`}>
                          {k}:{n}
                        </span>
                      ))}
                </td>
                <td>{flags.length > 0 && <span title={flags.join('. ')}><Badge tone="orange">tekshiring</Badge></span>}</td>
              </Row>
            );
          })}
        </Table>
        <p className="text-[12px] font-medium text-muted">
          Variantlar ustuni (Y-1): tanlangan harf:soni, yashil harf = kalit. Qator bosilsa savol tahlili ochiladi.
        </p>
      </Card>

    </>
  );
}

// Kontent URL ma'lumotiga (params/searchParams) bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function AdminExamDetail(props: Parameters<typeof AdminExamDetailContent>[0]) {
  return (
    <Suspense fallback={<BlockSkeleton />}>
      <AdminExamDetailContent {...props} />
    </Suspense>
  );
}
