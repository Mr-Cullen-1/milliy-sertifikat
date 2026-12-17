import Image from 'next/image';
import { redirect } from 'next/navigation';
import { Art } from '@/components/art';
import { ICONS } from '@/components/admin/icons';
import { getAdmin } from '@/lib/auth/admin';
import { AdminLoginForm } from './login-form';

export default async function AdminLoginPage() {
  if (await getAdmin()) redirect('/admin');
  const Shield = ICONS.audit;
  return (
    <div className="grid min-h-dvh bg-white lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:p-3">
      <section className="relative hidden flex-col rounded-[28px] bg-[#f0ebff] p-10 lg:flex">
        <div className="flex items-center gap-2.5">
          <Image src="/brand/aplus-mock-icon.png" alt="" width={44} height={44} className="size-11 rounded-xl" priority />
          <span className="font-heading text-[22px] font-bold tracking-tight text-ink">A+ Mock</span>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
          <Art name="mascot-laptop" width={300} priority />
          <div className="flex flex-col gap-2">
            <h2 className="font-heading text-[30px] leading-9 font-semibold tracking-tight text-ink">Milliy sertifikat · Matematika</h2>
            <p className="text-[16px] leading-6 font-medium text-muted">
              Imtihonlar, savollar va natijalarni
              <br />
              bir joyda boshqaring.
            </p>
          </div>
        </div>
      </section>

      <main className="flex items-center justify-center px-5 py-10 sm:px-8">
        <div className="flex w-full max-w-[420px] flex-col gap-8">
          <div className="flex items-center gap-2.5 lg:hidden">
            <Image src="/brand/aplus-mock-icon.png" alt="" width={40} height={40} className="size-10 rounded-xl" priority />
            <span className="font-heading text-[20px] font-bold tracking-tight text-ink">A+ Mock</span>
          </div>
          <div className="flex flex-col gap-3">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <Shield width={24} height={24} />
            </span>
            <h1 className="font-heading text-[32px] leading-10 font-semibold tracking-tight text-ink">Panelga kirish</h1>
            <p className="text-[15px] font-medium text-muted">Administrator va muharrirlar uchun</p>
          </div>
          <AdminLoginForm />
        </div>
      </main>
    </div>
  );
}
