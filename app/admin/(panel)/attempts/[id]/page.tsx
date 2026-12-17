import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { isStuck } from '@/components/admin/attempts-table';
import { ConfirmAction } from '@/components/admin/confirm';
import { ICONS } from '@/components/admin/icons';
import { AttemptStatusBadge, Badge, InfoBar, LinkBtn, ListCard, Num, PageHeader, Pager, Row, StatStrip, Table, Tabs } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { fmtClock, fmtDate, fmtDateTime, fmtScore, fmtSeconds, pageParam, strParam, uuidLike } from '@/lib/admin/format';
import { levelLabel, SECTION_SHORT, SUBMIT_REASON } from '@/lib/admin/labels';
import { describeKey, describeValue } from '@/lib/admin/question';
import { attemptDetailSchema, PAGE_SIZE } from '@/lib/admin/schemas';
import { requireAdmin } from '@/lib/auth/admin';
import { isAdminLevel } from '@/lib/auth/roles';
import { createClient } from '@/lib/supabase/server';
import { forceFinishAttemptAction } from '../../../actions';

type Filter = 'correct' | 'wrong' | 'skipped';

async function AdminAttemptDetailContent({ params, searchParams }: PageProps<'/admin/attempts/[id]'>) {
  const [{ id }, sp, admin] = await Promise.all([params, searchParams, requireAdmin()]);
  if (!uuidLike(id)) notFound();
  const page = pageParam(sp.page);
  const f = (['correct', 'wrong', 'skipped'] as const).find((x) => x === strParam(sp.f)) as Filter | undefined;

  const supabase = await createClient();
  const res = await supabase.rpc('admin_attempt_detail', { p_id: id });
  if (res.error) throw new Error(`admin_attempt_detail: ${res.error.message}`);
  if (!res.data) notFound();
  const { attempt: a, items } = attemptDetailSchema.parse(res.data);

  const stuck = isStuck(a);
  const spentMin = a.submitted_at ? Math.round((Date.parse(a.submitted_at) - Date.parse(a.started_at)) / 60000) : null;
  const isCorrect = (i: (typeof items)[number]) => i.answered && !!i.is_correct;
  const isWrong = (i: (typeof items)[number]) => i.answered && !i.is_correct;
  const counts = { all: items.length, correct: items.filter(isCorrect).length, wrong: items.filter(isWrong).length, skipped: items.filter((i) => !i.answered).length };
  const shown = items.filter((i) => (f === 'correct' ? isCorrect(i) : f === 'wrong' ? isWrong(i) : f === 'skipped' ? !i.answered : true));
  const rows = shown.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const tab = (x?: Filter) => `/admin/attempts/${id}${x ? `?f=${x}` : ''}`;
  const name = a.name || 'Ishtirokchi';

  return (
    <>
      <PageHeader
        title={`Variant ${a.exam_code ?? a.exam_title}`}
        description={`${name} · ${fmtDate(a.started_at)} · ${fmtClock(a.started_at)}${a.submitted_at ? ` – ${fmtClock(a.submitted_at)}` : ''}`}
        crumbs={[{ label: 'Natijalar', href: '/admin/attempts' }, { label: `${name} · ${a.exam_code ?? ''}` }]}
      >
        <AttemptStatusBadge status={a.status} />
        {a.is_tester && <Badge>test</Badge>}
        {stuck && <Badge tone="red">qotib qolgan</Badge>}
        <LinkBtn href={`/admin/participants/${a.user_id}`}>
          <ICONS.user width={16} height={16} /> Ishtirokchi profili
        </LinkBtn>
        <LinkBtn href={`/admin/exams/${a.exam_id}`}>
          <ICONS.chart width={16} height={16} /> Variant tahlili
        </LinkBtn>
        {isAdminLevel(admin.role) && a.status === 'in_progress' && (
          <ConfirmAction
            action={forceFinishAttemptAction}
            fields={{ attemptId: id }}
            label="Majburan yakunlash"
            title="Urinishni majburan yakunlaysizmi?"
            description="Urinish yopiladi va hozirgi javoblar bo'yicha ballanadi. Talaba qayta davom ettira olmaydi. Qotib qolgan (muddati o'tgan) urinishlar uchun."
            confirmLabel="Yakunlash"
            variant="secondary"
            size="md"
            danger
          />
        )}
      </PageHeader>

      {stuck && (
        <InfoBar tone="warn">
          Bu urinishning muddati {fmtDateTime(a.deadline_at)} da tugagan, lekin yopilmagan. «Majburan yakunlash» natijani hisoblaydi.
        </InfoBar>
      )}

      <StatStrip
        items={[
          { label: 'Taxminiy ball', value: fmtScore(a.scaled_score), unit: '/ 75', hint: a.raw_score === null ? undefined : `xom ball ${fmtScore(a.raw_score)} / ${fmtScore(a.max_raw)}` },
          { label: 'Daraja', value: levelLabel(a.level), hint: a.submit_reason ? SUBMIT_REASON[a.submit_reason] : undefined },
          { label: 'Sarflangan vaqt', value: spentMin === null ? '—' : spentMin, unit: '/ 150 daqiqa' },
          { label: 'Tab almashtirish', value: a.tab_switches, unit: 'marta', hint: a.tab_switches > 5 ? 'odatdagidan ko‘p' : undefined },
        ]}
      />

      <ListCard>
        <Tabs
          items={[
            { label: 'Barchasi', href: tab(), active: !f, count: counts.all },
            { label: "To'g'ri", href: tab('correct'), active: f === 'correct', count: counts.correct },
            { label: "Noto'g'ri", href: tab('wrong'), active: f === 'wrong', count: counts.wrong },
            { label: 'Javobsiz', href: tab('skipped'), active: f === 'skipped', count: counts.skipped },
          ]}
        />
        <Table
          bare
          caption="Urinish javoblari"
          empty={rows.length === 0 ? 'Bu bo‘limda savol yo‘q' : undefined}
          columns={['№', 'Savol', 'Tur', 'Javob', 'Kalit', 'Natija', { label: 'Xom ball', right: true }, { label: 'Vaqt', right: true }, { label: '', className: 'w-10' }]}
        >
          {rows.map((i) => {
            const result = !i.answered ? 'Javobsiz' : i.is_correct ? "To'g'ri" : i.score && i.score > 0 ? 'Qisman' : "Noto'g'ri";
            const tone = !i.answered ? 'gray' : i.is_correct ? 'green' : i.score && i.score > 0 ? 'orange' : 'red';
            return (
              <Row key={i.position} href={`/admin/questions/${i.question_id}`}>
                <td className="font-extrabold tabular-nums">{i.position}</td>
                <td className="font-bold whitespace-nowrap">
                  <Link href={`/admin/questions/${i.question_id}`} className="hover:text-accent hover:underline">
                    {i.external_id ?? i.question_id.slice(0, 8)}
                  </Link>
                </td>
                <td className="text-ink-soft">{SECTION_SHORT[i.section]}</td>
                <td className="max-w-[180px] truncate font-semibold" title={describeValue(i.type, i.value)}>
                  {describeValue(i.type, i.value)}
                </td>
                <td className="max-w-[180px] truncate text-success-ink" title={describeKey(i.type, i.key)}>
                  {describeKey(i.type, i.key)}
                </td>
                <td>
                  <Badge dot tone={tone}>
                    {result}
                  </Badge>
                </td>
                <Num>{i.score === null ? '—' : `${fmtScore(i.score)} / ${fmtScore(i.max_score)}`}</Num>
                <Num>{i.answered ? fmtSeconds(i.time_spent_sec) : '—'}</Num>
                <td className="text-faint">
                  <ICONS.chevron width={18} height={18} />
                </td>
              </Row>
            );
          })}
        </Table>
        <Pager basePath={`/admin/attempts/${id}`} params={{ f }} page={page} total={shown.length} pageSize={PAGE_SIZE} noun="savol" />
      </ListCard>
    </>
  );
}

// Kontent URL ma'lumotiga (params/searchParams) bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function AdminAttemptDetailPage(props: Parameters<typeof AdminAttemptDetailContent>[0]) {
  return (
    <Suspense fallback={<BlockSkeleton />}>
      <AdminAttemptDetailContent {...props} />
    </Suspense>
  );
}
