import { Suspense } from 'react';
import { FilterForm } from '@/components/admin/filter-form';
import { ICONS } from '@/components/admin/icons';
import { Modal } from '@/components/admin/modal';
import { CreateStaffForm, StaffAccessPanel } from '@/components/admin/staff-actions';
import { Avatar, Badge, EmptyState, InfoBar, LinkBtn, ListCard, MasterDetail, PageHeader, Pager, PillSelect, Row, SearchBox, SidePanel, Table, Tabs } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { fmtDate, pageParam, strParam } from '@/lib/admin/format';
import { PAGE_SIZE } from '@/lib/admin/schemas';
import { requireAdmin, staffRoleOf } from '@/lib/auth/admin';
import { ROLE_LABEL } from '@/lib/auth/roles';
import { createAdminClient } from '@/lib/supabase/admin';


async function AdminStaffContent({ searchParams }: PageProps<'/admin/staff'>) {
  const [me, sp] = await Promise.all([requireAdmin({ superOnly: true }), searchParams]);
  const page = pageParam(sp.page);
  const view = (['admin', 'editor'] as const).find((r) => r === strParam(sp.view));
  const q = strParam(sp.q)?.toLowerCase().slice(0, 60);
  const roleFilter = (['admin', 'editor'] as const).find((r) => r === strParam(sp.role));
  const sel = strParam(sp.sel);

  const db = createAdminClient();
  const { data: staff, error } = await db.from('profiles').select('id, name, role, created_at').in('role', ['admin', 'editor']).order('created_at');
  if (error) throw new Error(`profiles: ${error.message}`);
  const all = (staff ?? []) as { id: string; name: string | null; role: 'admin' | 'editor'; created_at: string }[];

  // Email auth sxemasida: har xodim uchun alohida so'raladi (xodimlar kam)
  const users = await Promise.all(all.map((s) => db.auth.admin.getUserById(s.id)));
  const email = new Map(all.map((s, i) => [s.id, users[i]?.data.user?.email ?? '—']));
  const admins = all.filter((s) => s.role === 'admin').length;
  const panelRole = (s: (typeof all)[number]) => staffRoleOf(s.role, email.get(s.id));

  const role = view ?? roleFilter;
  const matched = all.filter((s) => (!role || s.role === role) && (!q || `${s.name ?? ''} ${email.get(s.id) ?? ''}`.toLowerCase().includes(q)));
  const rows = matched.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const selected = sel === 'none' ? undefined : (rows.find((r) => r.id === sel) ?? rows[0]);

  const filters = { q, role: roleFilter };
  const qsOf = (over: Record<string, string | undefined>) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries({ view, ...filters, ...over })) if (v) qs.set(k, String(v));
    return qs.size ? `/admin/staff?${qs}` : '/admin/staff';
  };
  const tab = (v?: 'admin' | 'editor') => (v ? `/admin/staff?view=${v}` : '/admin/staff');
  const hasFilters = !!(q || roleFilter);

  const list = (
    <ListCard>
      <Tabs
        items={[
          { label: 'Barchasi', href: tab(), active: !view, count: all.length },
          { label: 'Administrator', href: tab('admin'), active: view === 'admin', count: admins },
          { label: 'Metodist', href: tab('editor'), active: view === 'editor', count: all.length - admins },
        ]}
      />
      <FilterForm basePath="/admin/staff" keep={{ view }} clearHref={tab(view)} hasActive={hasFilters}>
        <SearchBox value={q} placeholder="Ism yoki elektron pochta" />
        {!view && <PillSelect name="role" value={roleFilter} label="Barcha rollar" options={[{ value: 'admin', label: 'Administrator' }, { value: 'editor', label: 'Metodist' }]} />}
      </FilterForm>
      {rows.length === 0 ? (
        <div className="p-6">
          <EmptyState title="Xodim topilmadi" hint="Qidiruvni o'zgartiring." action={<LinkBtn href={tab(view)}>Filtrlarni tozalash</LinkBtn>} />
        </div>
      ) : (
        <Table bare caption="Xodimlar" columns={['Xodim', 'Rol', 'Hisob yaratilgan', { label: '', className: 'w-10' }]}>
          {rows.map((s) => (
            <Row key={s.id} href={qsOf({ page: page > 1 ? String(page) : undefined, sel: s.id })} selected={selected?.id === s.id} keepScroll>
              <td>
                <span className="flex items-center gap-3">
                  <Avatar name={s.name || email.get(s.id) || '?'} size={36} />
                  <span className="flex min-w-0 flex-col leading-5">
                    <b className="truncate text-[14.5px] font-bold">
                      {s.name || '—'}
                      {s.id === me.id && (
                        <span className="ml-1.5 align-middle">
                          <Badge>siz</Badge>
                        </span>
                      )}
                    </b>
                    <span className="truncate text-[12.5px] font-medium text-muted">{email.get(s.id)}</span>
                  </span>
                </span>
              </td>
              <td>
                <Badge dot tone={panelRole(s) === 'superadmin' ? 'purple' : s.role === 'admin' ? 'orange' : 'gray'}>
                  {ROLE_LABEL[panelRole(s)]}
                </Badge>
              </td>
              <td className="whitespace-nowrap text-ink-soft">{fmtDate(s.created_at)}</td>
              <td className="text-faint">
                <ICONS.chevron width={18} height={18} />
              </td>
            </Row>
          ))}
        </Table>
      )}
      <Pager basePath="/admin/staff" params={{ view, ...filters }} page={page} total={matched.length} pageSize={PAGE_SIZE} noun="xodim" />
    </ListCard>
  );

  const panel = selected ? (
    <SidePanel title="Kirish huquqi" closeHref={qsOf({ page: page > 1 ? String(page) : undefined, sel: 'none' })}>
      <div className="flex items-center gap-3">
        <Avatar name={selected.name || email.get(selected.id) || '?'} size={52} />
        <div className="flex min-w-0 flex-col leading-5">
          <b className="truncate text-[17px]">{selected.name || '—'}</b>
          <span className="truncate text-[13.5px] font-medium text-muted">{email.get(selected.id)}</span>
        </div>
      </div>
      <StaffAccessPanel id={selected.id} role={selected.role} isSelf={selected.id === me.id} lastAdmin={selected.role === 'admin' && admins <= 1} superadmin={panelRole(selected) === 'superadmin'} />
    </SidePanel>
  ) : undefined;

  return (
    <>
      <PageHeader title="Xodimlar" description="Admin paneliga kiradigan hisoblar. Faqat superadmin boshqaradi; hamma amal audit jurnaliga yoziladi.">
        <Modal label="Xodim qo'shish" icon="userplus" variant="primary" title="Xodim qo'shish" description="Hisob darrov faol bo'ladi. Parolni xavfsiz kanal orqali bering; kirgach xodim uni «Hisob sozlamalari» da almashtira oladi.">
          <CreateStaffForm stacked />
        </Modal>
      </PageHeader>
      <MasterDetail list={list} panel={panel} />
      <InfoBar tone="info" icon="info">
        Administrator nashr, ishtirokchilar, natijalar va auditni boshqaradi, xodimlarni emas. Metodist savollar bilan hamma amalni qiladi (import, holat, arxivlash/tiklash, xabarlar); nashr qila olmaydi. Xodimlar va test akkauntlar faqat superadminda.
      </InfoBar>
    </>
  );
}

// Kontent bazaga bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function AdminStaffPage(props: Parameters<typeof AdminStaffContent>[0]) {
  return (
    <Suspense fallback={<BlockSkeleton />}>
      <AdminStaffContent {...props} />
    </Suspense>
  );
}
