import Link from 'next/link';
import { after } from 'next/server';
import type { ReactNode } from 'react';
import { CommandPalette, SearchButton } from '@/components/admin/command-palette';
import { ICONS } from '@/components/admin/icons';
import { AdminSidebar } from '@/components/admin/nav';
import { ToastProvider } from '@/components/admin/toast';
import { requireAdmin } from '@/lib/auth/admin';
import { sweepExpiredThrottled } from '@/lib/exam/sweep.server';
import { isAdminLevel } from '@/lib/auth/roles';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { adminLogoutAction } from '../actions';

/** Yon paneldagi "Xabarlar" nishoni uchun ochiq xabarlar soni. Xato bo'lsa (masalan migratsiya qo'llanmagan) panel ishlashda davom etadi. */
async function openReportsCount(): Promise<number> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc('admin_reports', { p_status: 'open', p_limit: 1, p_offset: 0 });
    if (error || !data || typeof data !== 'object' || Array.isArray(data)) return 0;
    return Number((data as { total?: number }).total ?? 0) || 0;
  } catch {
    return 0;
  }
}

/** Ochiq parol tiklash so'rovlari soni (faqat administrator darajasi ko'radi). Jadval yo'q bo'lsa (migratsiya qo'llanmagan) 0. */
async function openPasswordRequests(): Promise<number> {
  try {
    const { count, error } = await createAdminClient().from('password_requests').select('id', { count: 'exact', head: true }).eq('status', 'open');
    return error ? 0 : (count ?? 0);
  } catch {
    return 0;
  }
}

export default async function AdminPanelLayout({ children }: { children: ReactNode }) {
  const [admin, openReports] = await Promise.all([requireAdmin(), openReportsCount()]);
  // Muddati o'tib yopilmay qolgan urinishlar admin panel ochilganda ham yakunlanadi (fon rejimida)
  after(sweepExpiredThrottled);
  const openPasswords = isAdminLevel(admin.role) ? await openPasswordRequests() : 0;
  const Bell = ICONS.bell;
  const Logout = ICONS.logout;

  return (
    <ToastProvider>
      <div className="min-h-dvh bg-[#f7f7fc] font-heading lg:flex">
        <AdminSidebar
          role={admin.role}
          name={admin.name}
          email={admin.email}
          openReports={openReports}
          openPasswords={openPasswords}
          searchTrigger={<SearchButton variant="icon" />}
          logout={
            <form action={adminLogoutAction}>
              <button type="submit" title="Chiqish" aria-label="Chiqish" className="flex size-9 items-center justify-center rounded-xl text-muted hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-accent">
                <Logout />
              </button>
            </form>
          }
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="sticky top-0 z-20 hidden h-16 items-center gap-4 border-b border-line bg-white/90 px-8 backdrop-blur lg:flex">
            <nav id="admin-crumbs" aria-label="Joylashuv" className="min-w-0 flex-1" />
            <SearchButton />
            <Link
              href="/admin/reports"
              title={openReports > 0 ? `${openReports} ta ochiq xabar` : 'Xabarlar'}
              aria-label={openReports > 0 ? `Xabarlar: ${openReports} ta ochiq` : 'Xabarlar'}
              className="relative flex size-10 items-center justify-center rounded-xl text-ink-soft hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Bell width={20} height={20} />
              {openReports > 0 && <span className="absolute top-2 right-2.5 size-2 rounded-full bg-brand" aria-hidden />}
            </Link>
          </div>
          <main className="mx-auto flex w-full min-w-0 max-w-[1360px] flex-1 flex-col gap-6 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>
      <CommandPalette role={admin.role} />
    </ToastProvider>
  );
}
