'use client';

import Image from 'next/image';
import { isAdminLevel, isSuper, ROLE_LABEL, type StaffRole } from '@/lib/auth/roles';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { ICONS, type IconName } from './icons';

interface Item {
  href: string;
  label: string;
  icon: IconName;
  exact?: boolean;
  /** administrator darajasi (admin, superadmin) */
  adminOnly?: boolean;
  /** faqat superadmin */
  superOnly?: boolean;
  badge?: 'reports' | 'passwords';
}

export const NAV_GROUPS: { title: string; items: Item[] }[] = [
  {
    title: 'Umumiy',
    items: [
      { href: '/admin', label: 'Boshqaruv', icon: 'home', exact: true },
      { href: '/admin/stats', label: 'Statistika', icon: 'chart' },
      { href: '/admin/reports', label: 'Xabarlar', icon: 'inbox', badge: 'reports' },
    ],
  },
  {
    title: 'Kontent',
    items: [
      { href: '/admin/exams', label: 'Imtihonlar', icon: 'exam' },
      { href: '/admin/questions', label: 'Savollar banki', icon: 'bank' },
      { href: '/admin/practice', label: 'Mashqlar', icon: 'practice' },
      { href: '/admin/import', label: 'JSON import', icon: 'upload' },
    ],
  },
  {
    title: 'Ta’lim',
    items: [
      { href: '/admin/attempts', label: 'Natijalar', icon: 'results' },
      { href: '/admin/participants', label: 'Ishtirokchilar', icon: 'users' },
      { href: '/admin/password-requests', label: "Parol so'rovlari", icon: 'key', adminOnly: true, badge: 'passwords' },
    ],
  },
  {
    title: 'Tizim',
    items: [
      { href: '/admin/staff', label: 'Xodimlar', icon: 'staff', superOnly: true },
      { href: '/admin/audit', label: 'Audit jurnali', icon: 'audit', adminOnly: true },
    ],
  },
];

/** Menyu bandi shu rolga ko'rinadimi (server baribir o'zi tekshiradi). */
export const navVisible = (i: { adminOnly?: boolean; superOnly?: boolean }, role: StaffRole): boolean => (i.superOnly ? isSuper(role) : i.adminOnly ? isAdminLevel(role) : true);

interface Props {
  role: StaffRole;
  name: string;
  email: string;
  openReports: number;
  /** ochiq parol tiklash so'rovlari (administrator darajasi uchun) */
  openPasswords: number;
  logout: ReactNode;
}

const initials = (name: string, email: string): string => {
  const parts = (name || email).trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : '')).toUpperCase();
};

export function Brand() {
  return (
    <Link href="/admin" className="flex items-center gap-2.5 rounded-xl px-2 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
      <Image src="/brand/aplus-mock-icon.png" alt="" width={36} height={36} className="size-9 rounded-[10px]" priority />
      <span className="font-heading text-[19px] leading-6 font-bold tracking-tight text-ink">A+ Mock</span>
    </Link>
  );
}

function NavList({ role, openReports, openPasswords, onNavigate }: { role: Props['role']; openReports: number; openPasswords: number; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin bo‘limlari" className="flex flex-col gap-5">
      {NAV_GROUPS.map((g) => {
        const items = g.items.filter((i) => navVisible(i, role));
        if (items.length === 0) return null;
        return (
          <div key={g.title} className="flex flex-col gap-0.5">
            <p className="px-3 pb-1.5 text-[11px] font-extrabold tracking-[0.12em] text-faint uppercase">{g.title}</p>
            {items.map((i) => {
              const active = i.exact ? pathname === i.href : pathname === i.href || pathname.startsWith(`${i.href}/`);
              const Icon = ICONS[i.icon];
              return (
                <Link
                  key={i.href}
                  href={i.href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ' +
                    (active ? 'bg-accent-soft text-accent' : 'text-ink-soft hover:bg-surface hover:text-ink')
                  }
                >
                  <Icon width={20} height={20} className={active ? 'text-accent' : 'text-muted'} />
                  <span className="flex-1">{i.label}</span>
                  {i.badge === 'passwords' && openPasswords > 0 && (
                    <span className="min-w-5 rounded-full bg-brand-tint px-1.5 text-center text-[12px] leading-5 font-extrabold text-brand-ink" aria-label={`${openPasswords} ta ochiq parol so'rovi`}>
                      {openPasswords}
                    </span>
                  )}
                  {i.badge === 'reports' && openReports > 0 && (
                    <span className="min-w-5 rounded-full bg-brand-tint px-1.5 text-center text-[12px] leading-5 font-extrabold text-brand-ink" aria-label={`${openReports} ta ochiq xabar`}>
                      {openReports}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}

function Account({ role, name, email, logout }: Pick<Props, 'role' | 'name' | 'email' | 'logout'>) {
  return (
    <div className="flex items-center gap-2 border-t border-line pt-3">
      <Link href="/admin/account" title="Mening hisobim" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-1.5 py-1.5 hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[13px] font-extrabold text-accent">{initials(name, email)}</span>
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-[14px] font-bold text-ink">{name || email}</span>
          <span className="truncate text-[12px] font-medium text-muted">{ROLE_LABEL[role]}</span>
        </span>
      </Link>
      {logout}
    </div>
  );
}

/** Desktopda chap yon panel; mobilda yuqori satr va ochiladigan menyu. Faol bo'lim belgilanadi, rolga mos bo'limlar ko'rinadi. */
export function AdminSidebar(props: Props & { searchTrigger?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Sahifa almashganda menyu yopiladi
  const [prevPath, setPrevPath] = useState(pathname);
  if (pathname !== prevPath) {
    setPrevPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const Menu = ICONS.menu;
  const Close = ICONS.close;

  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col gap-5 overflow-y-auto border-r border-line bg-white px-3 py-4 lg:flex">
        <div className="px-1">
          <Brand />
        </div>
        <div className="flex-1">
          <NavList role={props.role} openReports={props.openReports} openPasswords={props.openPasswords} />
        </div>
        <Account {...props} />
      </aside>

      <div className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-line bg-white px-3 py-2 lg:hidden">
        <Brand />
        <div className="flex items-center gap-1.5">
          {props.searchTrigger}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="admin-mobile-nav"
            aria-label={open ? 'Menyuni yopish' : 'Menyuni ochish'}
            className="flex size-10 items-center justify-center rounded-xl border border-line-strong text-ink"
          >
            {open ? <Close /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <div id="admin-mobile-nav" className="fixed inset-x-0 top-[57px] bottom-0 z-20 overflow-y-auto bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-5">
            <NavList role={props.role} openReports={props.openReports} openPasswords={props.openPasswords} onNavigate={() => setOpen(false)} />
            <Account {...props} />
          </div>
        </div>
      )}
    </>
  );
}
