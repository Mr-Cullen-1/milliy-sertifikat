import 'server-only';
import { redirect } from 'next/navigation';
import { SUPERADMIN_EMAILS } from '../../config/staff';
import { createAdminClient } from '../supabase/admin';
import { createClient } from '../supabase/server';
import { isAdminLevel, isSuper, resolveRole, type StaffRole } from './roles';

export interface AdminUser {
  id: string;
  email: string;
  role: StaffRole;
  name: string;
}

/** Superadmin emaillari: config/staff.ts + SUPERADMIN_EMAILS muhit o'zgaruvchisi (kichik harfda). */
export function superadminEmails(): string[] {
  const extra = (process.env.SUPERADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return [...SUPERADMIN_EMAILS.map((e) => e.toLowerCase()), ...extra];
}

export const staffRoleOf = (db: 'admin' | 'editor', email: string | null | undefined): StaffRole => resolveRole(db, email, superadminEmails());

/** Joriy sessiya xodim (superadmin, admin yoki metodist) bo'lsa o'sha foydalanuvchi; aks holda null. */
export async function getAdmin(): Promise<AdminUser | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims.sub;
  if (!id) return null;
  const { data: profile } = await supabase.from('profiles').select('name, role').eq('id', id).maybeSingle();
  if (!profile || (profile.role !== 'admin' && profile.role !== 'editor')) return null;
  const email = String(data.claims.email ?? '');
  return { id, email, role: staffRoleOf(profile.role, email), name: profile.name };
}

/**
 * Admin hududi uchun himoya. Har sahifada va HAR server amalida chaqiriladi (proxy faqat sessiya borligini tekshiradi).
 * adminOnly: nashr/arxiv/ishtirokchilar/CSV/audit kabi amallar administrator darajasiga (admin va superadmin);
 * superOnly: xodimlar va test akkauntlar faqat superadminga. Metodist savollar bilan ishlaydi.
 */
export async function requireAdmin(opts: { adminOnly?: boolean; superOnly?: boolean } = {}): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) redirect('/admin/login');
  if (opts.superOnly && !isSuper(admin.role)) redirect('/admin?denied=1');
  if (opts.adminOnly && !isAdminLevel(admin.role)) redirect('/admin?denied=1');
  return admin;
}

/** Xodimlar ro'yxati (id -> ism va panel roli). Email auth sxemasida: xodimlar kam, shuning uchun alohida so'raladi. */
export async function loadStaffRoles(): Promise<Map<string, { name: string; role: StaffRole; email: string }>> {
  const db = createAdminClient();
  const { data, error } = await db.from('profiles').select('id, name, role').in('role', ['admin', 'editor']).order('created_at');
  if (error) throw new Error(`profiles: ${error.message}`);
  const rows = (data ?? []) as { id: string; name: string | null; role: 'admin' | 'editor' }[];
  const users = await Promise.all(rows.map((s) => db.auth.admin.getUserById(s.id)));
  return new Map(rows.map((s, i) => [s.id, { name: s.name || 'Xodim', role: staffRoleOf(s.role, users[i]?.data.user?.email), email: users[i]?.data.user?.email ?? '—' }]));
}
