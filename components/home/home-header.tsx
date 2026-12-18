'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { LangSwitcher } from '@/components/i18n/lang-switcher';
import { useT } from '@/components/i18n/provider';
import { LogoutDialog } from '@/components/logout-button';
import { initials, shortName } from '@/lib/home/name';
import { ChevronDownIcon, LogOutIcon, UserIcon } from './icons';

const NAV = [
  { key: 'home', href: '/' },
  { key: 'exams', href: '/exams' },
  { key: 'practice', href: '/practice' },
  { key: 'history', href: '/history' },
  { key: 'mistakes', href: '/mistakes' },
  { key: 'dtm', href: '/dtm' },
] as const;

/**
 * Bosh sahifa navbari (maket: reference.html): oq, 88 px + 1 px chiziq; logotip, 6 bo'lim (faol: "Bosh sahifa"), til va profil menyusi.
 * Bo'limlar lg dan kattada; kichikda pastki navigatsiya paneli (BottomNav) ishlaydi.
 */
export type HeaderKey = (typeof NAV)[number]['key'];

/** fullName bo'lmasa (kirmagan foydalanuvchi): faqat logotip va til; bo'limlar va profil menyusi ko'rsatilmaydi. */
export function HomeHeader({ fullName, active = 'home' }: { fullName?: string; active?: HeaderKey | null }) {
  const t = useT();
  const label = {
    home: t('common.home'),
    exams: t('nav.exams'),
    practice: t('nav.practice'),
    history: t('nav.history'),
    mistakes: t('nav.mistakes'),
    dtm: t('nav.dtm'),
  } as const;

  return (
    <header className="border-b border-[#e7e7f0] bg-white">
      <div className="mx-auto flex h-16 w-full max-w-[2200px] items-center justify-between gap-3 page-x lg:h-[clamp(60px,8.7vh,88px)]">
        <Link href="/" aria-label={`A+ Mock · ${t('common.home')}`} className="flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
          <Image src="/brand/aplus-mock-icon.png" alt="" width={48} height={48} priority className="relative -top-0.5 size-10 shrink-0 lg:size-12" />
          <span className={`text-[22px] font-[785] tracking-[-1.1px] whitespace-nowrap text-[#1e1b39] lg:text-[27px] lg:tracking-[-1.35px] ${fullName === undefined ? '' : 'max-xl:lg:sr-only'}`}>A+ Mock</span>
        </Link>

        {fullName === undefined ? <span className="mr-auto" /> : <nav aria-label={t('nav.menu')} className="mr-auto ml-6 hidden h-full items-center gap-4 lg:flex xl:ml-[58px] xl:gap-[35px]">
          {NAV.map((n) => {
            const isActive = n.key === active;
            return (
              <Link
                key={n.key}
                href={n.href}
                aria-current={isActive ? 'page' : undefined}
                className={
                  'relative flex h-full items-center text-[15.5px] tracking-[-.35px] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ' +
                  (isActive
                    ? 'font-[675] text-[#5632c5] after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-t-[3px] after:bg-[#6740e1] after:content-[""]'
                    : 'font-[545] text-[#5b5971] hover:text-[#1e1b39]')
                }
              >
                {label[n.key]}
              </Link>
            );
          })}
        </nav>}

        <div className="flex items-center gap-2 sm:gap-[23px]">
          <LangSwitcher variant="plain" />
          {fullName !== undefined && (
            <>
              <span aria-hidden className="hidden h-[27px] w-px bg-[#e7e7f0] sm:block" />
              <ProfileMenu fullName={fullName} />
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function ProfileMenu({ fullName }: { fullName: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    // birinchi bandga fokus: klaviatura bilan darrov tanlash mumkin
    root.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const arrowNav = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const items = [...(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
  };

  const item = 'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] font-[560] text-[#1e1b39] transition hover:bg-[#f4f0ff] focus-visible:bg-[#f4f0ff] focus-visible:outline-none';

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${t('profile.navLabel')}: ${fullName}`}
        title={fullName}
        className="flex items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
      >
        <span className="flex size-[41px] items-center justify-center rounded-full bg-[#ebe6ff] text-[15px] font-bold text-[#5b39c3]">{initials(fullName)}</span>
        <span className="hidden max-w-[150px] truncate text-[15px] font-[625] text-[#1e1b39] xl:block">{shortName(fullName)}</span>
        <ChevronDownIcon size={16} className={`hidden text-[#1e1b39] transition sm:block ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={t('profile.navLabel')}
          onKeyDown={arrowNav}
          className="absolute top-[calc(100%+10px)] right-0 z-50 w-56 rounded-2xl border border-[#e7e7f0] bg-white p-1.5 shadow-[0_12px_32px_-12px_rgba(40,34,79,0.35)]"
        >
          <Link href="/profile" role="menuitem" className={item} onClick={() => setOpen(false)}>
            <UserIcon size={18} className="text-[#6041ce]" />
            {t('profile.navLabel')}
          </Link>
          <button
            type="button"
            role="menuitem"
            className={item}
            onClick={() => {
              setOpen(false);
              setLogoutOpen(true);
            }}
          >
            <LogOutIcon size={18} className="text-[#6c6b83]" />
            {t('nav.logout')}
          </button>
        </div>
      )}
      <LogoutDialog open={logoutOpen} onClose={() => setLogoutOpen(false)} />
    </div>
  );
}
