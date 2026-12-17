import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { isStuck } from '@/components/admin/attempts-table';
import { ConfirmAction } from '@/components/admin/confirm';
import { AttemptStatusBadge, Badge, Card, linkClass, Meta, Notice, Num, PageHeader, Row, Stat, Table } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { fmtDateTime, fmtMinutes, fmtPct, fmtSeconds, showPhone, uuidLike } from '@/lib/admin/format';
import { blockLabel, levelLabel, SECTION_SHORT, SUBMIT_REASON } from '@/lib/admin/labels';
import { describeKey, describeValue } from '@/lib/admin/question';
import { attemptDetailSchema } from '@/lib/admin/schemas';
import { requireAdmin } from '@/lib/auth/admin';
import { createClient } from '@/lib/supabase/server';
import { forceFinishAttemptAction } from '../../../actions';

async function AdminAttemptDetailContent({ params }: PageProps<'/admin/attempts/[id]'>) {
  const [{ id }, admin] = await Promise.all([params, requireAdmin()]);
  if (!uuidLike(id)) notFound();

  const supabase = await createClient();
  const res = await supabase.rpc('admin_attempt_detail', { p_id: id });
  if (res.error) throw new Error(`admin_attempt_detail: ${res.error.message}`);
  if (!res.data) notFound();
  const { attempt: a, items } = attemptDetailSchema.parse(res.data);

  const stuck = isStuck(a);
  const spentMin = a.submitted_at ? Math.round((Date.parse(a.submitted_at) - Date.parse(a.started_at)) / 60000) : null;
  const answered = items.filter((i) => i.answered).length;
  const correct = items.filter((i) => i.is_correct).length;
  const flagged = items.filter((i) => i.flagged).length;
  const sections = (['y1', 'y2', 'o'] as const).map((t) => {
    const list = items.filter((i) => i.section === t);
    return { t, total: list.length, answered: list.filter((i) => i.answered).length, correct: list.filter((i) => i.is_correct).length };
  });
  const title = `${a.exam_code ?? a.exam_title} · ${a.name || 'Ishtirokchi'}`;

  return (
    <>
      <PageHeader
        title={title}
        crumbs={[{ label: 'Natijalar', href: '/admin/attempts' }, { label: a.name || a.id.slice(0, 8) }]}
      >
        <AttemptStatusBadge status={a.status} />
        {a.is_tester && <Badge>test</Badge>}
        {stuck && <Badge tone="red">qotib qolgan</Badge>}
        {admin.role === 'admin' && a.status === 'in_progress' && (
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

      {stuck && <Notice tone="warn">Bu urinishning muddati {fmtDateTime(a.deadline_at)} da tugagan, lekin yopilmagan (talaba sahifani qayta ochmagan bo&apos;lishi mumkin). «Majburan yakunlash» natijani hisoblaydi.</Notice>}
      {a.tab_switches > 5 && <Notice tone="warn">Imtihon vaqtida {a.tab_switches} marta boshqa oynaga o&apos;tilgan.</Notice>}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Taxminiy ball" value={a.scaled_score ?? '—'} hint={`daraja: ${levelLabel(a.level)}`} />
        <Stat label="Xom ball" value={a.raw_score === null ? '—' : `${a.raw_score} / ${a.max_raw}`} />
        <Stat label="Javob berilgan" value={`${answered} / ${items.length}`} hint={`to'liq to'g'ri: ${correct} (${fmtPct(correct, items.length)}) · belgilangan: ${flagged}`} />
        <Stat label="Sarflangan vaqt" value={fmtMinutes(spentMin)} hint={a.submit_reason ? SUBMIT_REASON[a.submit_reason] : undefined} />
      </div>

      <Card>
        <Meta
          items={[
            {
              label: 'Ishtirokchi',
              value: (
                <Link href={`/admin/participants/${a.user_id}`} className={linkClass}>
                  {a.name || '—'}
                </Link>
              ),
            },
            { label: 'Telefon / sinf', value: `${showPhone(a.phone, admin.role === 'admin')} · ${a.grade ?? '—'}` },
            {
              label: 'Variant',
              value: (
                <Link href={`/admin/exams/${a.exam_id}`} className={linkClass}>
                  {a.exam_code ?? a.exam_title}
                </Link>
              ),
            },
            { label: 'Tab almashtirish', value: a.tab_switches },
            { label: 'Boshlangan', value: fmtDateTime(a.started_at) },
            { label: 'Topshirilgan', value: fmtDateTime(a.submitted_at) },
            { label: 'Muddat', value: fmtDateTime(a.deadline_at) },
            { label: 'ID', value: <code className="text-[12px]">{a.id}</code> },
          ]}
        />
      </Card>

      <Card title="Bo'limlar bo'yicha">
        <Table columns={['Bo‘lim', { label: 'Topshiriq', right: true }, { label: 'Javob berilgan', right: true }, { label: "To'liq to'g'ri", right: true }]} caption="Bo'limlar">
          {sections.map((s) => (
            <Row key={s.t}>
              <td className="font-bold">{SECTION_SHORT[s.t]}</td>
              <Num>{s.total}</Num>
              <Num>{s.answered}</Num>
              <Num>
                {s.correct} <span className="text-[12px] text-muted">({fmtPct(s.correct, s.total)})</span>
              </Num>
            </Row>
          ))}
        </Table>
      </Card>

      <Card title="Savolma-savol" description="Javob, kalit va har savolga sarflangan vaqt. Qator bosilsa savol ochiladi.">
        <Table
          columns={['#', 'Tur', "Bo'lim", 'Qiyinlik', 'Javobi', 'Kalit', 'Natija', { label: 'Ball', right: true }, { label: 'Vaqt', right: true }, 'Belgi']}
          caption="Urinish javoblari"
        >
          {items.map((i) => {
            const result = !i.answered ? 'javobsiz' : i.is_correct ? "to'g'ri" : i.score && i.score > 0 ? 'qisman' : "noto'g'ri";
            const tone = !i.answered ? 'gray' : i.is_correct ? 'green' : i.score && i.score > 0 ? 'orange' : 'red';
            return (
              <Row key={i.position} href={`/admin/questions/${i.question_id}`}>
                <td className="font-extrabold">{i.position}</td>
                <td>{SECTION_SHORT[i.section]}</td>
                <td className="max-w-[170px] truncate" title={blockLabel(i.block_id)}>
                  {blockLabel(i.block_id)}
                </td>
                <td>{i.difficulty}</td>
                <td className="max-w-[200px] truncate font-semibold" title={describeValue(i.type, i.value)}>
                  {describeValue(i.type, i.value)}
                </td>
                <td className="max-w-[200px] truncate text-success-ink" title={describeKey(i.type, i.key)}>
                  {describeKey(i.type, i.key)}
                </td>
                <td>
                  <Badge tone={tone}>{result}</Badge>
                </td>
                <Num>{i.score === null ? '—' : `${i.score}/${i.max_score ?? '?'}`}</Num>
                <Num>{i.answered ? fmtSeconds(i.time_spent_sec) : '—'}</Num>
                <td>{i.flagged && <Badge tone="purple">belgilangan</Badge>}</td>
              </Row>
            );
          })}
        </Table>
      </Card>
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
