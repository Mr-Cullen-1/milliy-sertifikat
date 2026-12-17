import { ICONS } from '@/components/admin/icons';
import { ChangePasswordForm } from '@/components/admin/staff-actions';
import { Avatar, Badge, PageHeader } from '@/components/admin/ui';
import { requireAdmin } from '@/lib/auth/admin';
import { ROLE_LABEL } from '@/lib/auth/roles';
import { adminLogoutAction } from '@/app/admin/actions';

export default async function AdminAccountPage() {
  const me = await requireAdmin();
  return (
    <>
      <PageHeader title="Hisob sozlamalari" description="Shaxsiy profilingiz va panelga kirish ma'lumotlari." />
      <div className="grid items-start gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(30,27,57,0.04)]">
          <div className="flex items-center gap-3">
            <Avatar name={me.name || me.email || '?'} size={52} />
            <div className="flex min-w-0 flex-col leading-5">
              <b className="truncate text-[17px]">{me.name || '—'}</b>
              <span className="mt-0.5">
                <Badge tone={me.role === 'superadmin' ? 'purple' : me.role === 'admin' ? 'orange' : 'gray'}>{ROLE_LABEL[me.role]}</Badge>
              </span>
            </div>
          </div>
          <nav aria-label="Hisob" className="flex flex-col gap-1 border-t border-line pt-3">
            <span aria-current="page" className="flex items-center gap-3 rounded-xl bg-accent-soft px-3 py-2.5 text-[14.5px] font-bold text-accent">
              <ICONS.key width={18} height={18} /> Parolni o&apos;zgartirish
            </span>
            <form action={adminLogoutAction}>
              <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14.5px] font-bold text-ink hover:bg-surface">
                <ICONS.logout width={18} height={18} /> Chiqish
              </button>
            </form>
          </nav>
        </section>

        <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6 shadow-[0_1px_2px_rgba(30,27,57,0.04)]">
          <div className="flex flex-col gap-1">
            <h2 className="font-heading text-[22px] leading-8 font-semibold">Parolni o&apos;zgartirish</h2>
            <p className="text-[14.5px] font-medium text-muted">{me.email}</p>
          </div>
          <ChangePasswordForm />
        </section>
      </div>
    </>
  );
}
