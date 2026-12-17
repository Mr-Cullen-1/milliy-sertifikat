'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode, type SVGProps } from 'react';

type Icon = (p: SVGProps<SVGSVGElement>) => ReactNode;
const svg = (children: ReactNode): Icon =>
  function IconSvg(p) {
    return (
      <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...p}>
        {children}
      </svg>
    );
  };

const ICONS = {
  home: svg(<path d="M3 11l9-8 9 8M5 10v10h14V10" />),
  chart: svg(<path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />),
  exam: svg(<><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h4" /></>),
  question: svg(<><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 015 .5c0 1.7-2.5 2-2.5 3.5M12 17h.01" /></>),
  practice: svg(<path d="M4 6h16M4 12h16M4 18h10" />),
  flag: svg(<path d="M5 21V4M5 4h11l-2 4 2 4H5" />),
  upload: svg(<path d="M12 16V4M7 9l5-5 5 5M4 20h16" />),
  users: svg(<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0113 0M16 4.5a3.5 3.5 0 010 7M18 14a6.5 6.5 0 013.5 6" /></>),
  results: svg(<path d="M9 11l3 3 8-8M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2h9" />),
  staff: svg(<><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" /><path d="M9 12l2 2 4-4" /></>),
  audit: svg(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>),
  menu: svg(<path d="M4 7h16M4 12h16M4 17h16" />),
  close: svg(<path d="M6 6l12 12M18 6L6 18" />),
};

interface Item {
  href: string;
  label: string;
  icon: keyof typeof ICONS;
  exact?: boolean;
  adminOnly?: boolean;
  badge?: 'reports';
}

const GROUPS: { title?: string; items: Item[] }[] = [
  {
    items: [
      { href: '/admin', label: 'Boshqaruv', icon: 'home', exact: true },
      { href: '/admin/stats', label: 'Statistika', icon: 'chart' },
    ],
  },
  {
    title: 'Kontent',
    items: [
      { href: '/admin/exams', label: 'Imtihonlar', icon: 'exam' },
      { href: '/admin/questions', label: 'Savollar', icon: 'question' },
      { href: '/admin/practice', label: 'Mashq', icon: 'practice' },
      { href: '/admin/reports', label: 'Xabarlar', icon: 'flag', badge: 'reports' },
      { href: '/admin/import', label: 'Yuklash', icon: 'upload' },
    ],
  },
  {
    title: 'Odamlar',
    items: [
      { href: '/admin/participants', label: 'Ishtirokchilar', icon: 'users' },
      { href: '/admin/attempts', label: 'Natijalar', icon: 'results' },
    ],
  },
  {
    title: 'Tizim',
    items: [
      { href: '/admin/staff', label: 'Xodimlar', icon: 'staff', adminOnly: true },
      { href: '/admin/audit', label: 'Audit jurnali', icon: 'audit', adminOnly: true },
    ],
  },
];

interface Props {
  role: 'admin' | 'editor';
  name: string;
  email: string;
  openReports: number;
  logout: ReactNode;
}

function NavList({ role, openReports, onNavigate }: { role: Props['role']; openReports: number; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin bo‘limlari" className="flex flex-col gap-4">
      {GROUPS.map((g, gi) => {
        const items = g.items.filter((i) => !i.adminOnly || role === 'admin');
        if (items.length === 0) return null;
        return (
          <div key={gi} className="flex flex-col gap-0.5">
            {g.title && <p className="px-3 pb-1 text-[11px] font-bold tracking-wider text-faint uppercase">{g.title}</p>}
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
                    'flex items-center gap-2.5 rounded-lg px-3 py-2 text-[14px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ' +
                    (active ? 'bg-accent-soft text-accent' : 'text-ink-soft hover:bg-surface hover:text-ink')
                  }
                >
                  <Icon />
                  <span className="flex-1">{i.label}</span>
                  {i.badge === 'reports' && openReports > 0 && (
                    <span className="rounded-full bg-brand px-1.5 text-[11px] leading-5 font-extrabold text-white" aria-label={`${openReports} ta ochiq xabar`}>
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
    <div className="flex flex-col gap-2 border-t border-line pt-3">
      <Link href="/admin/account" className="flex flex-col rounded-lg px-3 py-1.5 hover:bg-surface">
        <span className="truncate text-[13px] font-bold text-ink">{name || email}</span>
        <span className="truncate text-[12px] font-medium text-muted">
          {email} · {role === 'admin' ? 'admin' : 'muharrir'}
        </span>
      </Link>
      <div className="px-3">{logout}</div>
    </div>
  );
}

/** Desktopda chap yon panel; mobilda yuqori satr va ochiladigan menyu. Faol bo'lim belgilanadi, rolga mos bo'limlar ko'rinadi. */
export function AdminSidebar(props: Props) {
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
      <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col gap-4 overflow-y-auto border-r border-line bg-white px-3 py-4 lg:flex">
        <Link href="/admin" className="px-3 font-heading text-[17px] leading-6 font-semibold text-ink">
          Milliy sertifikat
          <span className="block text-[12px] font-bold text-brand-ink">Boshqaruv paneli</span>
        </Link>
        <div className="flex-1">
          <NavList role={props.role} openReports={props.openReports} />
        </div>
        <Account {...props} />
      </aside>

      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-white px-4 py-2.5 lg:hidden">
        <Link href="/admin" className="font-heading text-[16px] font-semibold text-ink">
          Admin · Milliy sertifikat
        </Link>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="admin-mobile-nav"
          aria-label={open ? 'Menyuni yopish' : 'Menyuni ochish'}
          className="flex size-10 items-center justify-center rounded-lg border border-line-strong text-ink"
        >
          {open ? <Close /> : <Menu />}
        </button>
      </div>
      {open && (
        <div id="admin-mobile-nav" className="fixed inset-x-0 top-[57px] bottom-0 z-20 overflow-y-auto bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-4">
            <NavList role={props.role} openReports={props.openReports} onNavigate={() => setOpen(false)} />
            <Account {...props} />
          </div>
        </div>
      )}
    </>
  );
}
