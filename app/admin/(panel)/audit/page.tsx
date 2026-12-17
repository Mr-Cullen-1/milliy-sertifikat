import Link from 'next/link';
import { Suspense } from 'react';
import { FilterBar, InputField, linkClass, PageHeader, Pager, Row, SelectField, Table } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { fmtDateTime, isDay, pageParam, strParam, uuidLike } from '@/lib/admin/format';
import { AUDIT_ACTION, auditLabel } from '@/lib/admin/labels';
import { PAGE_SIZE } from '@/lib/admin/schemas';
import { requireAdmin } from '@/lib/auth/admin';
import { createClient } from '@/lib/supabase/server';

const ENTITY_HREF: Record<string, (id: string) => string> = {
  exam: (id) => `/admin/exams/${id}`,
  question: (id) => `/admin/questions/${id}`,
  attempt: (id) => `/admin/attempts/${id}`,
  profile: (id) => `/admin/participants/${id}`,
};

const DETAIL_KEY: Record<string, string> = { created: 'yangi', existing: 'mavjud', exam: 'variant', from: 'oldin', to: 'keyin', role: 'rol', fields: 'maydonlar', count: 'soni', rows: 'qatorlar', attempts: 'urinishlar' };

function Details({ value }: { value: unknown }) {
  if (!value || typeof value !== 'object' || Object.keys(value).length === 0) return <span className="text-muted">—</span>;
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-[13px]">
      {Object.entries(value as Record<string, unknown>).map(([k, v]) => (
        <span key={k} className="whitespace-nowrap">
          <span className="text-muted">{DETAIL_KEY[k] ?? k}:</span> {Array.isArray(v) ? v.join(', ') : String(v)}
        </span>
      ))}
    </span>
  );
}

async function AdminAuditContent({ searchParams }: PageProps<'/admin/audit'>) {
  const [sp] = await Promise.all([searchParams, requireAdmin({ adminOnly: true })]);
  const page = pageParam(sp.page);
  const action = strParam(sp.action) && strParam(sp.action)! in AUDIT_ACTION ? strParam(sp.action) : undefined;
  const actorParam = strParam(sp.actor);
  const actor = uuidLike(actorParam) ? actorParam : undefined;
  const from = isDay(strParam(sp.from)) ? strParam(sp.from) : undefined;
  const to = isDay(strParam(sp.to)) ? strParam(sp.to) : undefined;

  const supabase = await createClient();
  let query = supabase
    .from('audit_log')
    .select('id, actor, action, entity, entity_id, details, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (action) query = query.eq('action', action);
  if (actor) query = query.eq('actor', actor);
  if (from) query = query.gte('created_at', `${from}T00:00:00+05:00`);
  if (to) query = query.lte('created_at', `${to}T23:59:59.999+05:00`);

  const [{ data, count, error }, staff] = await Promise.all([query, supabase.from('profiles').select('id, name, role').in('role', ['admin', 'editor'])]);
  if (error) throw new Error(`audit_log: ${error.message}`);
  const who = new Map((staff.data ?? []).map((s) => [s.id, `${s.name || 'Xodim'} (${s.role === 'admin' ? 'admin' : 'muharrir'})`]));

  const params = { action, actor, from, to };
  const active = [
    action && { label: 'Amal', value: auditLabel(action) },
    actor && { label: 'Kim', value: who.get(actor) ?? actor.slice(0, 8) },
    from && { label: 'Dan', value: from },
    to && { label: 'Gacha', value: to },
  ].filter((x): x is { label: string; value: string } => !!x);

  return (
    <>
      <PageHeader title="Audit jurnali" description="Admin amallari: kim, qachon, nima qilgan. Yozuvlar o'zgartirilmaydi va o'chirilmaydi." />
      <FilterBar basePath="/admin/audit" active={active}>
        <SelectField label="Amal" name="action" value={action} options={Object.entries(AUDIT_ACTION).map(([value, label]) => ({ value, label }))} />
        <SelectField label="Kim" name="actor" value={actor} options={[...who.entries()].map(([value, label]) => ({ value, label }))} />
        <InputField label="Dan" name="from" value={from} type="date" />
        <InputField label="Gacha" name="to" value={to} type="date" />
      </FilterBar>

      <Pager basePath="/admin/audit" params={params} page={page} total={count ?? 0} pageSize={PAGE_SIZE} />
      <Table columns={['Vaqt', 'Amal', 'Obyekt', 'Tafsilot', 'Kim']} empty={(data ?? []).length === 0 ? "Yozuv yo'q" : undefined} caption="Audit jurnali">
        {(data ?? []).map((r) => {
          const href = r.entity && r.entity_id && ENTITY_HREF[r.entity] ? ENTITY_HREF[r.entity]!(r.entity_id) : null;
          return (
            <Row key={r.id}>
              <td className="whitespace-nowrap">{fmtDateTime(r.created_at)}</td>
              <td className="font-bold">{auditLabel(r.action)}</td>
              <td className="max-w-[220px] truncate text-[13px]">
                {href ? (
                  <Link href={href} className={linkClass}>
                    {r.entity} {r.entity_id?.slice(0, 8)}
                  </Link>
                ) : (
                  [r.entity, r.entity_id?.slice(0, 8)].filter(Boolean).join(' ') || '—'
                )}
              </td>
              <td>
                <Details value={r.details} />
              </td>
              <td className="whitespace-nowrap text-[13px]">{r.actor ? (who.get(r.actor) ?? `${r.actor.slice(0, 8)} (olib tashlangan)`) : '—'}</td>
            </Row>
          );
        })}
      </Table>
      <Pager basePath="/admin/audit" params={params} page={page} total={count ?? 0} pageSize={PAGE_SIZE} />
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
