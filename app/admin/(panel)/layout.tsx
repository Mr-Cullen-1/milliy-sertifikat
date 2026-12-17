import type { ReactNode } from 'react';
import { AdminSidebar } from '@/components/admin/nav';
import { ToastProvider } from '@/components/admin/toast';
import { requireAdmin } from '@/lib/auth/admin';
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

export default async function AdminPanelLayout({ children }: { children: ReactNode }) {
  const [admin, openReports] = await Promise.all([requireAdmin(), openReportsCount()]);

  return (
    <ToastProvider>
      <div className="min-h-dvh bg-surface lg:flex">
        <AdminSidebar
          role={admin.role}
          name={admin.name}
          email={admin.email}
          openReports={openReports}
          logout={
            <form action={adminLogoutAction}>
              <button type="submit" className="text-[13px] font-bold text-accent underline-offset-4 hover:underline">
                Chiqish
              </button>
            </form>
          }
        />
        <main className="mx-auto flex w-full min-w-0 max-w-[1360px] flex-1 flex-col gap-6 px-4 py-6 lg:px-8">{children}</main>
      </div>
    </ToastProvider>
  );
}
