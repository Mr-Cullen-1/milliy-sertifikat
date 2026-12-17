import { Suspense } from 'react';
import { CreateStaffForm, StaffRowActions } from '@/components/admin/staff-actions';
import { Badge, Card, Notice, PageHeader, Row, Table } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { fmtDateTime } from '@/lib/admin/format';
import { requireAdmin } from '@/lib/auth/admin';
import { createAdminClient } from '@/lib/supabase/admin';

async function AdminStaffContent() {
  const me = await requireAdmin({ adminOnly: true });
  const db = createAdminClient();
  const { data: staff, error } = await db.from('profiles').select('id, name, role, created_at').in('role', ['admin', 'editor']).order('created_at');
  if (error) throw new Error(`profiles: ${error.message}`);

  // Email va oxirgi kirish auth sxemasida: har xodim uchun alohida so'raladi (xodimlar kam)
  const users = await Promise.all((staff ?? []).map((s) => db.auth.admin.getUserById(s.id)));
  const info = new Map((staff ?? []).map((s, i) => [s.id, { email: users[i]?.data.user?.email ?? '—', last: users[i]?.data.user?.last_sign_in_at ?? null }]));
  const admins = (staff ?? []).filter((s) => s.role === 'admin').length;

  return (
    <>
      <PageHeader title="Xodimlar" description="Admin paneliga kiradigan hisoblar. Faqat admin ko'radi va boshqaradi; hamma amal audit jurnaliga yoziladi." />

      <Notice tone="info" title="Rollar">
        <b>Admin</b>: hamma narsa: variant nashr/arxiv, ishtirokchilar (Pro, tahrir, o&apos;chirish), xodimlar, audit, CSV. <b>Muharrir</b>: savollarni, statistikani va natijalarni ko&apos;radi, JSON yuklaydi, savolni
        ko&apos;rib chiqishga yuboradi va xabarlarni yopadi; nashr qila olmaydi.
      </Notice>

      <Card title={`Xodimlar (${(staff ?? []).length})`}>
        <Table columns={['Ism', 'Email', 'Rol', 'Oxirgi kirish', "Qo'shilgan", 'Amal']} caption="Xodimlar">
          {(staff ?? []).map((s) => (
            <Row key={s.id}>
              <td className="font-bold">
                {s.name || '—'}
                {s.id === me.id && (
                  <span className="ml-1.5">
                    <Badge tone="gray">siz</Badge>
                  </span>
                )}
              </td>
              <td>{info.get(s.id)?.email}</td>
              <td>
                <Badge tone={s.role === 'admin' ? 'purple' : 'gray'}>{s.role === 'admin' ? 'Admin' : 'Muharrir'}</Badge>
              </td>
              <td className="whitespace-nowrap">{fmtDateTime(info.get(s.id)?.last)}</td>
              <td className="whitespace-nowrap">{fmtDateTime(s.created_at)}</td>
              <td>
                {s.role === 'admin' && admins <= 1 ? (
                  <StaffRowActions id={s.id} role="admin" isSelf />
                ) : (
                  <StaffRowActions id={s.id} role={s.role as 'admin' | 'editor'} isSelf={s.id === me.id} />
                )}
              </td>
            </Row>
          ))}
        </Table>
        {admins <= 1 && <p className="text-[12px] font-medium text-muted">Oxirgi adminni pasaytirib yoki olib tashlab bo&apos;lmaydi.</p>}
      </Card>

      <Card title="Xodim qo'shish" description="Hisob darrov faol bo'ladi (email tasdiqlash shart emas). Parolni xavfsiz kanal orqali bering; kirgach xodim uni «Mening hisobim» da almashtira oladi.">
        <CreateStaffForm />
      </Card>
    </>
  );
}

// Kontent bazaga bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function AdminStaffPage() {
  return (
    <Suspense fallback={<BlockSkeleton />}>
      <AdminStaffContent />
    </Suspense>
  );
}
