import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { isStuck } from '@/components/admin/attempts-table';
import { ICONS } from '@/components/admin/icons';
import { Modal } from '@/components/admin/modal';
import { DeleteParticipant, EditParticipantForm, ProToggle, TesterLinkButton } from '@/components/admin/participant-actions';
import { AttemptStatusBadge, Badge, Card, DetailRows, EmptyState, InfoBar, LetterTile, ListCard, PageHeader, Pager, Row, StatStrip, Table, Tabs } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { fmtDate, fmtDateTime, fmtPct, fmtScore, pageParam, pct, showPhone, strParam, uuidLike } from '@/lib/admin/format';
import { blockLabel, langLabel, levelLabel, platformLabel, PRACTICE_MODE } from '@/lib/admin/labels';
import { PAGE_SIZE, participantDetailSchema } from '@/lib/admin/schemas';
import { requireAdmin } from '@/lib/auth/admin';
import { isAdminLevel, isSuper } from '@/lib/auth/roles';
import { createClient } from '@/lib/supabase/server';

type Tab = 'exams' | 'practice' | 'profile';

async function AdminParticipantDetailContent({ params, searchParams }: PageProps<'/admin/participants/[id]'>) {
  const [{ id }, sp, admin] = await Promise.all([params, searchParams, requireAdmin()]);
  if (!uuidLike(id)) notFound();
  const tab: Tab = (['practice', 'profile'] as const).find((t) => t === strParam(sp.tab)) ?? 'exams';
  const page = pageParam(sp.page);

  const supabase = await createClient();
  const res = await supabase.rpc('admin_participant_detail', { p_id: id });
  if (res.error) throw new Error(`admin_participant_detail: ${res.error.message}`);
  if (!res.data) notFound();
  const d = participantDetailSchema.parse(res.data);
  const p = d.profile;
  const isAdmin = isAdminLevel(admin.role);
  const superAdmin = isSuper(admin.role);

  const submitted = d.attempts.filter((a) => a.status === 'submitted');
  const best = Math.max(0, ...submitted.map((a) => a.scaled_score ?? 0));
  const weak = d.blocks.filter((b) => b.answered >= 5).sort((a, b) => a.correct / a.answered - b.correct / b.answered)[0];
  const tabHref = (t: Tab) => `/admin/participants/${id}${t === 'exams' ? '' : `?tab=${t}`}`;
  const spent = (a: (typeof d.attempts)[number]) => (a.submitted_at ? `${Math.round((Date.parse(a.submitted_at) - Date.parse(a.started_at)) / 60000)} daq` : '—');
  const attemptRows = d.attempts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const practiceRows = d.practice.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const sub = [p.grade ? `${p.grade}-sinf` : null, langLabel(p.lang), platformLabel(p.platform), showPhone(p.phone, isAdmin)].filter(Boolean).join(' · ');

  return (
    <>
      <PageHeader title={p.name || 'Ishtirokchi'} description={sub} crumbs={[{ label: 'Ishtirokchilar', href: '/admin/participants' }, { label: p.name || p.id.slice(0, 8) }]}>
        {p.is_tester && <Badge>test akkaunt</Badge>}
        {p.is_guest && <Badge tone="gray">mehmon hisob</Badge>}
        {p.is_pro && <Badge tone="purple">Pro</Badge>}
        {isAdmin && !p.is_tester && (
          <Modal label="Tahrirlash" icon="user" title="Ma'lumotni tuzatish" description="Xato kiritilgan ism, telefon yoki sinfni to'g'rilash. O'zgarish audit jurnaliga yoziladi.">
            <EditParticipantForm id={p.id} name={p.name} phone={p.phone ?? ''} grade={p.grade ?? '11'} />
          </Modal>
        )}
        {isAdmin && <ProToggle id={p.id} isPro={p.is_pro} />}
        {superAdmin && p.is_tester && <TesterLinkButton id={p.id} />}
      </PageHeader>

      <StatStrip
        items={[
          { label: 'Imtihonlar', value: d.attempts.length, unit: 'ta', hint: `topshirilgan ${submitted.length}` },
          { label: 'Eng yaxshi ball', value: submitted.length ? fmtScore(best) : '—', unit: '/ 75' },
          { label: "Mashg'ulotlar", value: d.practice_total, unit: 'ta' },
          { label: 'Xabarlar', value: d.reports, unit: 'ta', hint: 'savolda xato bor' },
        ]}
      />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <ListCard>
          <Tabs
            items={[
              { label: 'Imtihonlar', href: tabHref('exams'), active: tab === 'exams', count: d.attempts.length },
              { label: 'Mashqlar', href: tabHref('practice'), active: tab === 'practice', count: d.practice_total },
              { label: 'Profil', href: tabHref('profile'), active: tab === 'profile' },
            ]}
          />
          {tab === 'exams' && (
            <>
              <div className="flex items-center justify-between px-5 pt-4">
                <h2 className="font-heading text-[18px] font-semibold">Urinishlar tarixi</h2>
                {d.attempts.some((a) => isStuck(a)) && <Badge tone="red">qotib qolgan urinish bor</Badge>}
              </div>
              {d.attempts.length === 0 ? (
                <div className="p-6">
                  <EmptyState title="Hali imtihon topshirmagan" hint="Urinishlar shu yerda ko'rinadi." />
                </div>
              ) : (
                <div className="mt-3">
                  <Table bare caption="Urinishlar" columns={['Variant', 'Sana', { label: 'Ball / 75', right: true }, 'Daraja', { label: 'Vaqt', right: true }, { label: '', className: 'w-10' }]}>
                    {attemptRows.map((a) => (
                      <Row key={a.id} href={`/admin/attempts/${a.id}`} tone={isStuck(a) ? 'warn' : undefined}>
                        <td>
                          <span className="flex items-center gap-3">
                            <LetterTile code={a.exam_code ?? a.exam_title} size={32} />
                            <b className="text-[14.5px]">{a.exam_code ? `Variant ${a.exam_code}` : a.exam_title}</b>
                          </span>
                        </td>
                        <td className="whitespace-nowrap text-ink-soft">{fmtDate(a.started_at)}</td>
                        <td className="text-right font-bold tabular-nums">{a.status === 'submitted' ? fmtScore(a.scaled_score) : <AttemptStatusBadge status={a.status} />}</td>
                        <td>{a.level ? <Badge tone="purple">{levelLabel(a.level)}</Badge> : '—'}</td>
                        <td className="text-right whitespace-nowrap tabular-nums">{spent(a)}</td>
                        <td className="text-faint">
                          <ICONS.chevron width={18} height={18} />
                        </td>
                      </Row>
                    ))}
                  </Table>
                </div>
              )}
              <Pager basePath={`/admin/participants/${id}`} params={{}} page={page} total={d.attempts.length} pageSize={PAGE_SIZE} noun="urinish" />
            </>
          )}
          {tab === 'practice' && (
            <>
              {d.practice.length === 0 ? (
                <div className="p-6">
                  <EmptyState title="Mashq qilmagan" hint="Mashq sessiyalari shu yerda ko'rinadi." />
                </div>
              ) : (
                <Table bare caption="Mashq sessiyalari" columns={["Bo'lim", 'Rejim', { label: 'Natija', right: true }, 'Boshlangan']}>
                  {practiceRows.map((s) => (
                    <Row key={s.id}>
                      <td className="max-w-[240px] truncate font-bold">{blockLabel(s.block_id)}</td>
                      <td>{PRACTICE_MODE[s.mode] ?? s.mode}</td>
                      <td className="text-right tabular-nums">{s.status === 'submitted' ? `${s.correct_count ?? 0} / ${s.question_count}` : 'jarayonda'}</td>
                      <td className="whitespace-nowrap text-ink-soft">{fmtDateTime(s.started_at)}</td>
                    </Row>
                  ))}
                </Table>
              )}
              <Pager basePath={`/admin/participants/${id}`} params={{ tab: 'practice' }} page={page} total={d.practice.length} pageSize={PAGE_SIZE} noun="mashq" />
            </>
          )}
          {tab === 'profile' && (
            <div className="flex flex-col gap-4 p-5">
              <DetailRows
                items={[
                  { label: 'Telefon', value: <span className="whitespace-nowrap">{showPhone(p.phone, isAdmin)}</span> },
                  { label: 'Sinf', value: p.grade ? `${p.grade}-sinf` : '—' },
                  { label: 'Til', value: langLabel(p.lang) },
                  { label: 'Platforma', value: platformLabel(p.platform) },
                  { label: "Ro'yxatdan o'tgan", value: fmtDateTime(p.created_at) },
                  { label: 'Rozilik', value: p.consent_at ? fmtDateTime(p.consent_at) : "yo'q" },
                  { label: 'ID', value: <code className="text-[12px]">{p.id}</code> },
                ]}
              />
              {isAdmin && (
                <div className="flex flex-col gap-2 rounded-2xl border border-danger/25 p-4">
                  <h3 className="font-heading text-[16px] font-semibold text-danger">Xavfli amallar</h3>
                  <p className="text-[13.5px] font-medium text-muted">Foydalanuvchi ma&apos;lumotini o&apos;chirishni so&apos;raganda (Play Market talabi) ishlatiladi.</p>
                  <div>
                    <DeleteParticipant id={p.id} />
                  </div>
                </div>
              )}
            </div>
          )}
        </ListCard>

        <div className="flex min-w-0 flex-col gap-5">
          <Card title="Bo'limlar bo'yicha aniqlik" description="Mock va mashq javoblari birga.">
            {d.blocks.every((b) => b.answered === 0) ? (
              <p className="text-[14px] font-medium text-muted">Hali javob yo&apos;q</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {d.blocks
                  .filter((b) => b.answered > 0)
                  .map((b) => {
                    const v = pct(b.correct, b.answered) ?? 0;
                    return (
                      <li key={b.block_id} className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-3 text-[13.5px] font-bold">
                          <span className="truncate">{blockLabel(b.block_id)}</span>
                          <span className="tabular-nums">{v}%</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-track" role="img" aria-label={`${blockLabel(b.block_id)}: ${v}%`}>
                          <div className={`h-full rounded-full ${v < 50 ? 'bg-brand' : 'bg-accent'}`} style={{ width: `${v}%` }} />
                        </div>
                      </li>
                    );
                  })}
              </ul>
            )}
          </Card>
          {weak && (
            <InfoBar tone="info" icon="bulb">
              Eng zaif bo&apos;lim: <b>{blockLabel(weak.block_id)}</b> ({fmtPct(weak.correct, weak.answered)}). Shu bo&apos;limdan mashq tavsiya qilinadi.
            </InfoBar>
          )}
          <Link href="/admin/participants" className="text-[14px] font-bold text-accent hover:underline">
            ← Ishtirokchilar ro&apos;yxati
          </Link>
        </div>
      </div>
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
