import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { HBars } from '@/components/admin/charts';
import { DeleteParticipant, EditParticipantForm, ProToggle, TesterLinkButton } from '@/components/admin/participant-actions';
import { isStuck } from '@/components/admin/attempts-table';
import { AttemptStatusBadge, Badge, Card, Meta, Notice, Num, PageHeader, Row, Stat, Table } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { fmtDateTime, fmtPct, pct, showPhone, uuidLike } from '@/lib/admin/format';
import { blockLabel, levelLabel, platformLabel, PRACTICE_MODE } from '@/lib/admin/labels';
import { participantDetailSchema } from '@/lib/admin/schemas';
import { requireAdmin } from '@/lib/auth/admin';
import { createClient } from '@/lib/supabase/server';

async function AdminParticipantDetailContent({ params }: PageProps<'/admin/participants/[id]'>) {
  const [{ id }, admin] = await Promise.all([params, requireAdmin()]);
  if (!uuidLike(id)) notFound();

  const supabase = await createClient();
  const res = await supabase.rpc('admin_participant_detail', { p_id: id });
  if (res.error) throw new Error(`admin_participant_detail: ${res.error.message}`);
  if (!res.data) notFound();
  const d = participantDetailSchema.parse(res.data);
  const p = d.profile;
  const isAdmin = admin.role === 'admin';

  const submitted = d.attempts.filter((a) => a.status === 'submitted');
  const best = Math.max(0, ...submitted.map((a) => a.scaled_score ?? 0));
  const totalAnswered = d.blocks.reduce((s, b) => s + b.answered, 0);
  const totalCorrect = d.blocks.reduce((s, b) => s + b.correct, 0);
  const weak = d.blocks.filter((b) => b.answered >= 5).sort((a, b) => a.correct / a.answered - b.correct / b.answered)[0];

  return (
    <>
      <PageHeader title={p.name || 'Ishtirokchi'} crumbs={[{ label: 'Ishtirokchilar', href: '/admin/participants' }, { label: p.name || p.id.slice(0, 8) }]}>
        {p.is_tester && <Badge>test akkaunt</Badge>}
        {p.is_guest && <Badge tone="gray">mehmon hisob</Badge>}
        {p.is_pro && <Badge tone="purple">Pro</Badge>}
        {isAdmin && <ProToggle id={p.id} isPro={p.is_pro} />}
        {isAdmin && p.is_tester && <TesterLinkButton id={p.id} />}
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Mock urinishlari" value={d.attempts.length} hint={`topshirilgan ${submitted.length}`} />
        <Stat label="Eng yaxshi ball" value={submitted.length ? best : '—'} hint="75 ballik shkala, taxminiy" />
        <Stat label="Mashq sessiyalari" value={d.practice_total} />
        <Stat label="To'g'ri javoblar" value={fmtPct(totalCorrect, totalAnswered)} hint={`${totalAnswered} ta javob (mock + mashq)`} />
      </div>

      <Card>
        <Meta
          items={[
            { label: 'Telefon', value: showPhone(p.phone, admin.role === 'admin') },
            { label: 'Sinf', value: p.grade ?? '—' },
            { label: 'Til', value: p.lang?.toUpperCase() ?? '—' },
            { label: 'Platforma', value: platformLabel(p.platform) },
            { label: "Ro'yxatdan o'tgan", value: fmtDateTime(p.created_at) },
            { label: 'Rozilik', value: p.consent_at ? fmtDateTime(p.consent_at) : "yo'q" },
            { label: 'Savol xabarlari', value: d.reports },
            { label: 'ID', value: <code className="text-[12px]">{p.id}</code> },
          ]}
        />
      </Card>

      {isAdmin && !p.is_tester && (
        <Card title="Ma'lumotni tuzatish" description="Xato kiritilgan ism, telefon yoki sinfni to'g'rilash. O'zgarish audit jurnaliga yoziladi.">
          <EditParticipantForm id={p.id} name={p.name} phone={p.phone ?? ''} grade={p.grade ?? '11'} />
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Bo'limlar bo'yicha aniqlik" description="Mock va mashq javoblari birga (kamida bitta javob bo'lsa).">
          <HBars
            empty="Hali javob yo'q"
            rows={d.blocks.map((b) => ({ label: blockLabel(b.block_id), value: pct(b.correct, b.answered) ?? 0, max: 100, text: b.answered ? `${fmtPct(b.correct, b.answered)} · ${b.answered}` : '—', bg: 'bg-success' }))}
          />
          {weak && <p className="text-[13px] font-semibold text-muted">Eng zaif bo&apos;lim: <b className="text-ink">{blockLabel(weak.block_id)}</b> ({fmtPct(weak.correct, weak.answered)})</p>}
        </Card>

        <Card title="Mashq sessiyalari" description={d.practice_total > 30 ? `Oxirgi 30 tasi (jami ${d.practice_total})` : undefined}>
          <Table columns={["Bo'lim", 'Rejim', { label: 'Natija', right: true }, 'Boshlangan']} empty={d.practice.length === 0 ? "Mashq qilmagan" : undefined} caption="Mashq sessiyalari">
            {d.practice.map((s) => (
              <Row key={s.id}>
                <td className="max-w-[180px] truncate">{blockLabel(s.block_id)}</td>
                <td>{PRACTICE_MODE[s.mode] ?? s.mode}</td>
                <Num>{s.status === 'submitted' ? `${s.correct_count ?? 0}/${s.question_count}` : 'jarayonda'}</Num>
                <td className="whitespace-nowrap">{fmtDateTime(s.started_at)}</td>
              </Row>
            ))}
          </Table>
        </Card>
      </div>

      <Card title="Mock urinishlari">
        {d.attempts.some((a) => isStuck(a)) && <Notice tone="warn">Muddati o&apos;tgan, yopilmagan urinish bor: tafsilotda «Majburan yakunlash» mavjud.</Notice>}
        <Table
          columns={['Variant', 'Holat', { label: 'Xom / maks', right: true }, { label: 'Ball', right: true }, 'Daraja', { label: 'Tab', right: true }, 'Boshlangan']}
          empty={d.attempts.length === 0 ? "Mock topshirmagan" : undefined}
          caption="Mock urinishlari"
        >
          {d.attempts.map((a) => (
            <Row key={a.id} href={`/admin/attempts/${a.id}`} tone={isStuck(a) ? 'warn' : undefined}>
              <td className="font-bold">{a.exam_code ?? a.exam_title}</td>
              <td>
                <AttemptStatusBadge status={a.status} />
              </td>
              <Num>{a.raw_score === null ? '—' : `${a.raw_score} / ${a.max_raw}`}</Num>
              <Num>{a.scaled_score ?? '—'}</Num>
              <td>{levelLabel(a.level)}</td>
              <td className={`text-right tabular-nums ${a.tab_switches > 5 ? 'font-bold text-danger' : ''}`}>{a.tab_switches}</td>
              <td className="whitespace-nowrap">{fmtDateTime(a.started_at)}</td>
            </Row>
          ))}
        </Table>
      </Card>

      {isAdmin && (
        <Card title="Xavfli amallar" description="Foydalanuvchi ma'lumotini o'chirishni so'raganda (Play Market talabi) ishlatiladi.">
          <div>
            <DeleteParticipant id={p.id} />
          </div>
        </Card>
      )}
    </>
  );
}

// Kontent URL ma'lumotiga (params/searchParams) bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function AdminParticipantDetailPage(props: Parameters<typeof AdminParticipantDetailContent>[0]) {
  return (
    <Suspense fallback={<BlockSkeleton />}>
      <AdminParticipantDetailContent {...props} />
    </Suspense>
  );
}
