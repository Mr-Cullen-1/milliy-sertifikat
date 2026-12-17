import Link from 'next/link';
import { Suspense } from 'react';
import { FilterForm } from '@/components/admin/filter-form';
import { ICONS } from '@/components/admin/icons';
import { Badge, DetailRows, EmptyState, IconTile, LinkBtn, ListCard, MasterDetail, PageHeader, Pager, PillSelect, Row, SearchBox, SidePanel, Table } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { fmtClock, fmtDate, isDay, pageParam, strParam, uuidLike } from '@/lib/admin/format';
import { AUDIT_ACTION, auditLabel, auditStyle } from '@/lib/admin/labels';
import { PAGE_SIZE } from '@/lib/admin/schemas';
import { requireAdmin } from '@/lib/auth/admin';
import { createClient } from '@/lib/supabase/server';

const ENTITY_HREF: Record<string, (id: string) => string> = {
  exam: (id) => `/admin/exams/${id}`,
  question: (id) => `/admin/questions/${id}`,
  attempt: (id) => `/admin/attempts/${id}`,
  profile: (id) => `/admin/participants/${id}`,
};

const STATUS_LABEL: Record<string, string> = { draft: 'Qoralama', published: 'Ochiq', archived: 'Arxiv', review: "Ko'rikda" };
const DETAIL_KEY: Record<string, string> = { created: 'yangi', existing: 'mavjud', exam: 'variant', from: 'oldin', to: 'keyin', role: 'rol', fields: 'maydonlar', count: 'soni', rows: 'qatorlar', attempts: 'urinishlar' };
const hms = (iso: string) => new Date(iso).toLocaleTimeString('ru-RU', { timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit', second: '2-digit' });

async function AdminAuditContent({ searchParams }: PageProps<'/admin/audit'>) {
  const [sp] = await Promise.all([searchParams, requireAdmin({ adminOnly: true })]);
  const page = pageParam(sp.page);
  const action = strParam(sp.action) && strParam(sp.action)! in AUDIT_ACTION ? strParam(sp.action) : undefined;
  const actorParam = strParam(sp.actor);
  const actor = uuidLike(actorParam) ? actorParam : undefined;
  const day = isDay(strParam(sp.day)) ? strParam(sp.day) : undefined;
  const q = strParam(sp.q)?.slice(0, 60);
  const sel = strParam(sp.sel);

  const supabase = await createClient();
  let query = supabase
    .from('audit_log')
    .select('id, actor, action, entity, entity_id, details, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (action) query = query.eq('action', action);
  if (actor) query = query.eq('actor', actor);
  if (day) query = query.gte('created_at', `${day}T00:00:00+05:00`).lte('created_at', `${day}T23:59:59.999+05:00`);
  if (q) {
    if (/^[0-9a-f-]{36}$/i.test(q)) query = query.eq('entity_id', q);
    else {
      // «Variant E» yoki «E» kodi bo'yicha: avval variant id'lari topiladi
      const code = q.replace(/^variant\s+/i, '').replace(/[%_,()*\\]/g, '');
      const { data: ex } = code ? await supabase.from('exams').select('id').ilike('code', code) : { data: [] };
      const ids = (ex ?? []).map((e) => e.id);
      const safe = q.replace(/[%_,()*\\]/g, '');
      query = ids.length ? query.or(`entity_id.in.(${ids.join(',')}),entity.ilike.%${safe}%`) : query.ilike('entity', `%${safe}%`);
    }
  }

  const [{ data, count, error }, staff] = await Promise.all([query, supabase.from('profiles').select('id, name, role').in('role', ['admin', 'editor'])]);
  if (error) throw new Error(`audit_log: ${error.message}`);
  const rows = data ?? [];
  const who = new Map((staff.data ?? []).map((s) => [s.id, { name: s.name || 'Xodim', role: s.role === 'admin' ? 'Administrator' : 'Muharrir' }]));

  // Obyekt nomlari: variant kodi, ishtirokchi ismi, savol ID'si (shu sahifadagi qatorlar uchun)
  const idsOf = (entity: string) => [...new Set(rows.filter((r) => r.entity === entity && r.entity_id && uuidLike(r.entity_id)).map((r) => r.entity_id!))];
  const [exams, profiles, questions] = await Promise.all([
    idsOf('exam').length ? supabase.from('exams').select('id, code, title').in('id', idsOf('exam')) : { data: [] },
    idsOf('profile').length ? supabase.from('profiles').select('id, name').in('id', idsOf('profile')) : { data: [] },
    idsOf('question').length ? supabase.from('questions').select('id, external_id').in('id', idsOf('question')) : { data: [] },
  ]);
  const names = new Map<string, string>([
    ...(exams.data ?? []).map((e) => [e.id, e.code ? `Variant ${e.code}` : e.title] as [string, string]),
    ...(profiles.data ?? []).map((p) => [p.id, p.name || 'Ishtirokchi'] as [string, string]),
    ...(questions.data ?? []).map((x) => [x.id, x.external_id ?? x.id.slice(0, 8)] as [string, string]),
  ]);
  const objectName = (r: (typeof rows)[number]): string => (r.entity_id && names.get(r.entity_id)) || (r.entity === 'attempt' && r.entity_id ? `Urinish ${r.entity_id.slice(0, 8)}` : [r.entity, r.entity_id?.slice(0, 8)].filter(Boolean).join(' ') || '—');

  const filters = { action, actor, day, q };
  const hasFilters = !!(action || actor || day || q);
  const qsOf = (over: Record<string, string | undefined>) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...filters, ...over })) if (v) qs.set(k, String(v));
    return qs.size ? `/admin/audit?${qs}` : '/admin/audit';
  };
  const selected = sel === 'none' ? undefined : (rows.find((r) => String(r.id) === sel) ?? rows[0]);
  const closeHref = qsOf({ page: page > 1 ? String(page) : undefined, sel: 'none' });

  const list = (
    <ListCard>
      <FilterForm basePath="/admin/audit" clearHref="/admin/audit" hasActive={hasFilters}>
        <SearchBox value={q} placeholder="Obyekt yoki ID" />
        <PillSelect name="action" value={action} label="Barcha amallar" options={Object.entries(AUDIT_ACTION).map(([value, label]) => ({ value, label }))} />
        <PillSelect name="actor" value={actor} label="Xodim" options={[...who.entries()].map(([value, w]) => ({ value, label: w.name }))} />
        <input type="date" name="day" defaultValue={day ?? ''} aria-label="Sana" className="h-11 rounded-xl border border-line-strong bg-white px-3 text-[14.5px] font-medium text-ink outline-none focus:border-accent focus:ring-4 focus:ring-accent/15" />
      </FilterForm>
      {rows.length === 0 ? (
        <div className="p-6">
          {hasFilters ? <EmptyState title="Filtrga mos yozuv topilmadi" hint="Filtrlarni o'zgartiring." action={<LinkBtn href="/admin/audit">Filtrlarni tozalash</LinkBtn>} /> : <EmptyState title="Hali yozuv yo'q" hint="Admin amallari shu yerda ko'rinadi." />}
        </div>
      ) : (
        <Table bare caption="Audit jurnali" columns={['Vaqt', 'Amal', 'Obyekt', 'Xodim', { label: '', className: 'w-10' }]}>
          {rows.map((r) => {
            const st = auditStyle(r.action);
            return (
              <Row key={r.id} href={qsOf({ page: page > 1 ? String(page) : undefined, sel: String(r.id) })} selected={selected?.id === r.id} keepScroll>
                <td className="whitespace-nowrap">
                  <span className="flex flex-col leading-5">
                    <b className="tabular-nums">{fmtClock(r.created_at)}</b>
                    <span className="text-[12.5px] font-medium text-muted">{fmtDate(r.created_at)}</span>
                  </span>
                </td>
                <td>
                  <span className="flex items-center gap-3">
                    <IconTile icon={st.icon} tone={st.tone} size={34} />
                    <b className="text-[14.5px] font-bold">{auditLabel(r.action)}</b>
                  </span>
                </td>
                <td className="max-w-[200px] truncate font-medium">{objectName(r)}</td>
                <td className="whitespace-nowrap text-ink-soft">{r.actor ? (who.get(r.actor)?.name ?? 'Olib tashlangan') : '—'}</td>
                <td className="text-faint">
                  <ICONS.chevron width={18} height={18} />
                </td>
              </Row>
            );
          })}
        </Table>
      )}
      <Pager basePath="/admin/audit" params={filters} page={page} total={count ?? 0} pageSize={PAGE_SIZE} noun="yozuv" />
    </ListCard>
  );

  const detailsObj = selected && selected.details && typeof selected.details === 'object' && !Array.isArray(selected.details) ? (selected.details as Record<string, unknown>) : null;
  const from = detailsObj && typeof detailsObj.from === 'string' ? detailsObj.from : null;
  const to = detailsObj && typeof detailsObj.to === 'string' ? detailsObj.to : null;
  const href = selected?.entity && selected.entity_id && ENTITY_HREF[selected.entity] ? ENTITY_HREF[selected.entity]!(selected.entity_id) : null;
  const actorInfo = selected?.actor ? who.get(selected.actor) : undefined;

  const panel = selected ? (
    <SidePanel title="Amal tafsiloti" closeHref={closeHref}>
      <div className="flex items-center gap-3">
        <IconTile icon={auditStyle(selected.action).icon} tone={auditStyle(selected.action).tone} size={44} />
        <b className="text-[17px] leading-6">{auditLabel(selected.action)}</b>
      </div>
      <DetailRows
        items={[
          { label: 'Sana', value: fmtDate(selected.created_at) },
          { label: 'Vaqt', value: <span className="tabular-nums">{hms(selected.created_at)}</span> },
          { label: 'Xodim', value: actorInfo?.name ?? (selected.actor ? 'Olib tashlangan' : '—') },
          { label: 'Rol', value: actorInfo?.role ?? '—' },
          { label: 'Obyekt', value: href ? <Link href={href} className="inline-flex items-center gap-1 text-accent hover:underline">{objectName(selected)} <ICONS.external width={13} height={13} /></Link> : objectName(selected) },
        ]}
      />
      {(from || to) && (
        <div className="flex flex-col gap-2">
          <p className="text-[13px] font-bold text-muted">Holat o&apos;zgarishi</p>
          <div className="flex items-center gap-2">
            {from && <Badge>{STATUS_LABEL[from] ?? from}</Badge>}
            <ICONS.arrow width={16} height={16} className="text-muted" />
            {to && <Badge tone="green">{STATUS_LABEL[to] ?? to}</Badge>}
          </div>
        </div>
      )}
      {detailsObj && Object.keys(detailsObj).filter((k) => k !== 'from' && k !== 'to').length > 0 && (
        <dl className="flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
          {Object.entries(detailsObj)
            .filter(([k]) => k !== 'from' && k !== 'to')
            .map(([k, v]) => (
              <div key={k}>
                <dt className="inline text-muted">{DETAIL_KEY[k] ?? k}: </dt>
                <dd className="inline font-bold">{Array.isArray(v) ? v.join(', ') : String(v)}</dd>
              </div>
            ))}
        </dl>
      )}
      <details className="group rounded-xl border border-line">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-[14px] font-bold select-none [&::-webkit-details-marker]:hidden">
          Texnik tafsilotlar <ICONS.chevron width={16} height={16} className="rotate-90 transition group-open:-rotate-90" />
        </summary>
        <pre className="overflow-x-auto border-t border-line bg-surface px-4 py-3 font-mono text-[12px] leading-5 text-ink-soft">
          {[`action: ${selected.action}`, `actor: ${selected.actor ?? '—'}`, `entity: ${selected.entity ?? '—'}`, `id: ${selected.entity_id ?? '—'}`, `details: ${JSON.stringify(selected.details ?? null)}`].join('\n')}
        </pre>
      </details>
    </SidePanel>
  ) : undefined;

  return (
    <>
      <PageHeader title="Audit jurnali" description="So'nggi amallar · Toshkent vaqti. Yozuvlar o'zgartirilmaydi va o'chirilmaydi.">
        <Badge tone="purple">Faqat administrator</Badge>
      </PageHeader>
      <MasterDetail list={list} panel={panel} />
    </>
  );
}

// Kontent URL ma'lumotiga (params/searchParams) bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function AdminAuditPage(props: Parameters<typeof AdminAuditContent>[0]) {
  return (
    <Suspense fallback={<BlockSkeleton />}>
      <AdminAuditContent {...props} />
    </Suspense>
  );
}
