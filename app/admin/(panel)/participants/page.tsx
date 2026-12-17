import Link from 'next/link';
import { Suspense } from 'react';
import { FilterForm } from '@/components/admin/filter-form';
import { ICONS } from '@/components/admin/icons';
import { Modal } from '@/components/admin/modal';
import { CreateTesterForm, ProToggle, TesterLinkButton } from '@/components/admin/participant-actions';
import { Avatar, Badge, DetailRows, EmptyState, InfoBar, LinkBtn, ListCard, MasterDetail, MoreFilters, PageHeader, Pager, PillSelect, Row, SearchBox, SidePanel, Table, Tabs } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { GRADES } from '@/config/participant';
import { fmtDateTime, fmtScore, pageParam, showPhone, strParam } from '@/lib/admin/format';
import { langLabel, platformLabel, PLATFORM_LABEL } from '@/lib/admin/labels';
import { PAGE_SIZE, participantsPageSchema, type ParticipantRow } from '@/lib/admin/schemas';
import { requireAdmin } from '@/lib/auth/admin';
import { isAdminLevel, isSuper } from '@/lib/auth/roles';
import { LANGS } from '@/lib/i18n/config';
import { createClient } from '@/lib/supabase/server';

const SORTS = ['new', 'attempts', 'best', 'last', 'name'] as const;
const oneOf = <T extends string>(list: readonly T[], v: string | undefined): T | undefined => list.find((x) => x === v);

async function AdminParticipantsPageContent({ searchParams }: PageProps<'/admin/participants'>) {
  const [sp, admin] = await Promise.all([searchParams, requireAdmin()]);
  const isAdmin = isAdminLevel(admin.role);
  const superAdmin = isSuper(admin.role);
  const page = pageParam(sp.page);
  const q = strParam(sp.q)?.slice(0, 60);
  const grade = GRADES.find((g) => g.value === strParam(sp.grade))?.value;
  const lang = oneOf(LANGS, strParam(sp.lang));
  const view = oneOf(['pro', 'tester'] as const, strParam(sp.view));
  const platform = oneOf(['web', 'android', 'unknown'] as const, strParam(sp.platform));
  const sort = oneOf(SORTS, strParam(sp.sort)) ?? 'new';
  const sel = strParam(sp.sel);

  const supabase = await createClient();
  const base = { p_search: q, p_grade: grade, p_lang: lang, p_platform: platform };
  const call = (over: { p_limit: number; p_offset: number; p_pro?: boolean; p_tester?: 'only' | 'hide' }) => supabase.rpc('admin_participants', { ...base, p_sort: sort, ...over });
  const [res, cAll, cPro, cTest] = await Promise.all([
    call({ p_limit: PAGE_SIZE, p_offset: (page - 1) * PAGE_SIZE, p_pro: view === 'pro' ? true : undefined, p_tester: view === 'tester' ? 'only' : 'hide' }),
    call({ p_limit: 1, p_offset: 0, p_tester: 'hide' }),
    call({ p_limit: 1, p_offset: 0, p_pro: true, p_tester: 'hide' }),
    call({ p_limit: 1, p_offset: 0, p_tester: 'only' }),
  ]);
  for (const r of [res, cAll, cPro, cTest]) if (r.error) throw new Error(`admin_participants: ${r.error.message}`);
  const data = participantsPageSchema.parse(res.data);
  const total = (r: typeof cAll) => participantsPageSchema.parse(r.data).total;

  const filters = { q, grade, lang, platform, sort: sort === 'new' ? undefined : sort };
  const params = { ...filters, view };
  const hasFilters = !!(q || grade || lang || platform);
  const moreCount = (platform ? 1 : 0) + (sort !== 'new' ? 1 : 0);
  const qsOf = (over: Record<string, string | undefined>) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...params, ...over })) if (v) qs.set(k, String(v));
    return qs.size ? `/admin/participants?${qs}` : '/admin/participants';
  };
  const tab = (v?: 'pro' | 'tester') => qsOf({ view: v, page: undefined, sel: undefined });
  const exportQs = new URLSearchParams(Object.entries({ ...filters, tester: view === 'tester' ? 'only' : 'hide', pro: view === 'pro' ? '1' : undefined }).filter(([, v]) => !!v) as [string, string][]).toString();

  const selected: ParticipantRow | undefined = sel === 'none' ? undefined : (data.rows.find((r) => r.id === sel) ?? data.rows[0]);
  const rowHref = (id: string) => qsOf({ page: page > 1 ? String(page) : undefined, sel: id });
  const closeHref = qsOf({ page: page > 1 ? String(page) : undefined, sel: 'none' });
  const gradeLabel = (g: string | null) => (g ? `${g}-sinf` : '—');

  const list = (
    <ListCard>
      <Tabs
        items={[
          { label: 'Barchasi', href: tab(), active: !view, count: total(cAll).toLocaleString('ru-RU') },
          { label: 'Pro', href: tab('pro'), active: view === 'pro', count: total(cPro).toLocaleString('ru-RU') },
          { label: 'Test hisoblari', href: tab('tester'), active: view === 'tester', count: total(cTest) },
        ]}
      />
      <FilterForm basePath="/admin/participants" keep={{ view }} clearHref={tab(view)} hasActive={hasFilters}>
        <SearchBox value={q} placeholder="Ism yoki telefon orqali qidiring" />
        <PillSelect name="grade" value={grade} label="Barcha sinflar" options={GRADES.map((g) => ({ value: g.value, label: g.label }))} />
        <PillSelect name="lang" value={lang} label="Til" options={LANGS.map((l) => ({ value: l, label: langLabel(l) }))} />
        <MoreFilters count={moreCount}>
          <label className="flex flex-col gap-1 text-[13px] font-bold text-muted">
            Platforma
            <select name="platform" defaultValue={platform ?? ''} className="h-10 rounded-lg border border-line-strong px-2.5 text-[14px] font-medium text-ink">
              <option value="">Hammasi</option>
              {Object.entries(PLATFORM_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-[13px] font-bold text-muted">
            Saralash
            <select name="sort" defaultValue={sort === 'new' ? '' : sort} className="h-10 rounded-lg border border-line-strong px-2.5 text-[14px] font-medium text-ink">
              <option value="">Eng yangi</option>
              <option value="attempts">Urinishlar soni</option>
              <option value="best">Eng yaxshi ball</option>
              <option value="last">Oxirgi urinish</option>
              <option value="name">Ism (A–Z)</option>
            </select>
          </label>
        </MoreFilters>
      </FilterForm>

      {data.rows.length === 0 ? (
        <div className="p-6">
          {hasFilters ? (
            <EmptyState title="Filtrga mos ishtirokchi topilmadi" hint="Qidiruv yoki filtrlarni o'zgartiring." action={<LinkBtn href={tab(view)}>Filtrlarni tozalash</LinkBtn>} />
          ) : (
            <EmptyState title={view === 'tester' ? "Test hisobi yo'q" : "Hali ishtirokchi yo'q"} hint={view === 'tester' ? "«Test hisobini yaratish» tugmasi bilan qo'shing." : "Ishtirokchilar /start sahifasida ro'yxatdan o'tgach shu yerda ko'rinadi."} />
          )}
        </div>
      ) : (
        <Table bare caption="Ishtirokchilar" columns={['Ishtirokchi', 'Sinf', 'Tarif', { label: 'Urinishlar', right: true }, { label: 'Eng yaxshi ball', right: true }, { label: '', className: 'w-10' }]}>
          {data.rows.map((p) => (
            <Row key={p.id} href={rowHref(p.id)} selected={selected?.id === p.id} keepScroll>
              <td>
                <span className="flex items-center gap-3">
                  <Avatar name={p.name} size={36} />
                  <span className="flex flex-col leading-5">
                    <b className="text-[14.5px] font-bold">
                      {p.name}
                      {p.is_tester && (
                        <span className="ml-1.5 align-middle">
                          <Badge>test</Badge>
                        </span>
                      )}
                    </b>
                    <span className="text-[12.5px] font-medium whitespace-nowrap text-muted">{showPhone(p.phone, isAdmin)}</span>
                  </span>
                </span>
              </td>
              <td className="whitespace-nowrap text-ink-soft">{gradeLabel(p.grade)}</td>
              <td>{p.is_pro ? <Badge tone="purple">Pro</Badge> : <Badge>Oddiy</Badge>}</td>
              <td className="text-right tabular-nums">{p.attempts}</td>
              <td className="text-right font-bold tabular-nums">{fmtScore(p.best_scaled)}</td>
              <td className="text-faint">
                <ICONS.chevron width={18} height={18} />
              </td>
            </Row>
          ))}
        </Table>
      )}
      <Pager basePath="/admin/participants" params={params} page={page} total={data.total} pageSize={PAGE_SIZE} noun="ishtirokchi" />
    </ListCard>
  );

  const panel = selected ? (
    <SidePanel title="Ishtirokchi profili" closeHref={closeHref}>
      <div className="flex items-center gap-3">
        <Avatar name={selected.name} size={52} />
        <div className="flex min-w-0 flex-col leading-5">
          <b className="truncate text-[17px]">{selected.name}</b>
          <span className="text-[13.5px] font-medium text-muted">
            {gradeLabel(selected.grade)} · {langLabel(selected.lang)}
          </span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-surface p-3.5">
          <p className="text-[12.5px] font-semibold text-muted">Urinishlar</p>
          <p className="font-heading text-[24px] leading-8 font-semibold">{selected.attempts}</p>
        </div>
        <div className="rounded-xl bg-surface p-3.5">
          <p className="text-[12.5px] font-semibold text-muted">Eng yaxshi ball</p>
          <p className="font-heading text-[24px] leading-8 font-semibold">{fmtScore(selected.best_scaled)}</p>
        </div>
      </div>
      <DetailRows
        items={[
          { label: 'Telefon', value: <span className="whitespace-nowrap">{showPhone(selected.phone, isAdmin)}</span> },
          { label: "Ro'yxatdan o'tgan", value: fmtDateTime(selected.created_at) },
          { label: 'Oxirgi urinish', value: fmtDateTime(selected.last_attempt_at) },
          { label: 'Platforma', value: platformLabel(selected.platform) },
          { label: 'Rozilik', value: selected.consent_at ? 'Berilgan' : "Yo'q" },
          { label: 'Tarif', value: selected.is_pro ? <Badge tone="purple">Pro</Badge> : <Badge>Oddiy</Badge> },
        ]}
      />
      {isAdmin && !selected.is_pro && <InfoBar tone="info" icon="crown">Pro huquqi qoralama va arxiv variantlarni ochib topshirish imkonini beradi.</InfoBar>}
      <div className="flex flex-wrap items-center gap-3">
        {isAdmin && <ProToggle id={selected.id} isPro={selected.is_pro} />}
        {superAdmin && selected.is_tester && <TesterLinkButton id={selected.id} />}
        <Link href={`/admin/participants/${selected.id}`} className="ml-auto inline-flex items-center gap-1.5 text-[15px] font-bold text-accent hover:underline">
          To&apos;liq profil <ICONS.arrow width={16} height={16} />
        </Link>
      </div>
    </SidePanel>
  ) : undefined;

  return (
    <>
      <PageHeader title="Ishtirokchilar" description="Ro'yxatdan o'tgan o'quvchilar. Qatorni tanlang: yon panelda qisqa ma'lumot, «To'liq profil» da urinishlar va mashqlar.">
        {isAdmin && (
          <LinkBtn href={`/admin/participants/export${exportQs ? `?${exportQs}` : ''}`} download>
            <ICONS.download width={16} height={16} /> CSV
          </LinkBtn>
        )}
        {superAdmin && (
          <Modal label="Test hisobini yaratish" icon="userplus" variant="primary" title="Test o'quvchi akkaunti" description="Pro huquqi bilan yaratiladi: qoralama variantlarni ham ochib topshira oladi. Test akkauntlar statistikaga kirmaydi.">
            <CreateTesterForm />
          </Modal>
        )}
      </PageHeader>
      <MasterDetail list={list} panel={panel} />
    </>
  );
}

// Kontent URL ma'lumotiga (params/searchParams) bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function AdminParticipantsPage(props: Parameters<typeof AdminParticipantsPageContent>[0]) {
  return (
    <Suspense fallback={<BlockSkeleton />}>
      <AdminParticipantsPageContent {...props} />
    </Suspense>
  );
}
