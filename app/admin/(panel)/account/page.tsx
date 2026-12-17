import { ChangePasswordForm } from '@/components/admin/staff-actions';
import { Card, Meta, PageHeader } from '@/components/admin/ui';
import { requireAdmin } from '@/lib/auth/admin';

export default async function AdminAccountPage() {
  const me = await requireAdmin();
  return (
    <>
      <PageHeader title="Mening hisobim" description="Shaxsiy ma'lumot va parol." />
      <Card>
        <Meta
          items={[
            { label: 'Ism', value: me.name || '—' },
            { label: 'Email', value: me.email },
            { label: 'Rol', value: me.role === 'admin' ? 'Admin' : 'Muharrir' },
          ]}
        />
      </Card>
      <Card title="Parolni almashtirish" description="Joriy parol tekshiriladi. Kamida 10 belgi, harf va raqam bilan.">
        <ChangePasswordForm />
      </Card>
    </>
  );
}
