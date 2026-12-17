'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ICONS, type IconName } from './icons';
import { navVisible, NAV_GROUPS } from './nav';
import type { StaffRole } from '@/lib/auth/roles';

const OPEN_EVENT = 'admin:palette';

/** Qidiruv oynasini ochuvchi tugma ("bar": yuqori satrdagi keng maydon, "icon": mobil). */
export function SearchButton({ variant = 'bar' }: { variant?: 'bar' | 'icon' }) {
  const Search = ICONS.search;
  const open = () => window.dispatchEvent(new Event(OPEN_EVENT));
  if (variant === 'icon') {
    return (
      <button type="button" onClick={open} aria-label="Qidirish" className="flex size-10 items-center justify-center rounded-xl border border-line-strong text-ink">
        <Search />
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={open}
      aria-keyshortcuts="Control+K Meta+K"
      className="flex h-10 w-full max-w-[340px] items-center gap-2.5 rounded-xl border border-line bg-white px-3 text-[14px] font-medium text-muted transition hover:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <Search className="text-muted" />
      <span className="flex-1 text-left">Qidirish…</span>
      <kbd className="rounded-md bg-track px-1.5 py-0.5 text-[11px] font-bold text-muted">Ctrl K</kbd>
    </button>
  );
}

interface Entry {
  key: string;
  label: string;
  hint?: string;
  href: string;
  icon: IconName;
}

/**
 * Buyruqlar oynasi (Ctrl/Cmd+K): bo'limga o'tish va ishtirokchi/natija/savol bo'yicha qidirish.
 * Native <dialog>: Esc yopadi, fokus ochgan joyiga qaytadi. Yuqoriga/pastga va Enter bilan boshqariladi.
 */
export function CommandPalette({ role }: { role: StaffRole }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);

  useEffect(() => {
    const open = () => {
      setQ('');
      setActive(0);
      ref.current?.showModal();
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener(OPEN_EVENT, open);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener(OPEN_EVENT, open);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const entries = useMemo<Entry[]>(() => {
    const term = q.trim();
    const lower = term.toLowerCase();
    const pages: Entry[] = NAV_GROUPS.flatMap((g) => g.items.filter((i) => navVisible(i, role)).map((i) => ({ key: i.href, label: i.label, hint: g.title, href: i.href, icon: i.icon }))).filter(
      (e) => !lower || e.label.toLowerCase().includes(lower),
    );
    if (!term) return pages;
    const enc = encodeURIComponent(term.slice(0, 60));
    const searches: Entry[] = [
      { key: 'p', label: `Ishtirokchilar: «${term}»`, hint: 'ism yoki telefon', href: `/admin/participants?q=${enc}`, icon: 'users' },
      { key: 'a', label: `Natijalar: «${term}»`, hint: 'ism yoki telefon', href: `/admin/attempts?q=${enc}`, icon: 'results' },
      { key: 'q', label: `Savollar: «${term}»`, hint: 'ID yoki matn', href: `/admin/questions?q=${enc}`, icon: 'bank' },
    ];
    return [...searches, ...pages];
  }, [q, role]);

  const go = (e: Entry | undefined) => {
    if (!e) return;
    ref.current?.close();
    router.push(e.href);
  };

  return (
    <dialog
      ref={ref}
      aria-label="Qidirish va o‘tish"
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close();
      }}
      className="mx-auto mt-[12vh] w-[min(92vw,560px)] rounded-2xl border border-line-strong bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
    >
      <div className="flex flex-col">
        <div className="flex items-center gap-2.5 border-b border-line px-4">
          <ICONS.search className="text-muted" />
          <input
            value={q}
            autoFocus
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((a) => Math.min(entries.length - 1, a + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => Math.max(0, a - 1));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                go(entries[active]);
              }
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls="admin-palette-list"
            aria-activedescendant={entries[active] ? `palette-${entries[active].key}` : undefined}
            placeholder="Bo‘lim yoki ishtirokchi, savol, natija qidiring…"
            className="h-12 flex-1 bg-transparent text-[15px] font-medium outline-none placeholder:text-faint"
          />
          <kbd className="rounded-md bg-track px-1.5 py-0.5 text-[11px] font-bold text-muted">Esc</kbd>
        </div>
        <ul id="admin-palette-list" role="listbox" aria-label="Natijalar" className="max-h-[50vh] overflow-y-auto p-2">
          {entries.length === 0 && <li className="px-3 py-6 text-center text-[14px] font-medium text-muted">Hech narsa topilmadi</li>}
          {entries.map((e, i) => {
            const Icon = ICONS[e.icon];
            return (
              <li
                key={e.key}
                id={`palette-${e.key}`}
                role="option"
                aria-selected={i === active}
                onMouseMove={() => setActive(i)}
                onClick={() => go(e)}
                className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-bold ${i === active ? 'bg-accent-soft text-accent' : 'text-ink'}`}
              >
                <Icon className={i === active ? 'text-accent' : 'text-muted'} />
                <span className="flex-1 truncate">{e.label}</span>
                {e.hint && <span className="text-[12px] font-medium text-muted">{e.hint}</span>}
              </li>
            );
          })}
        </ul>
      </div>
    </dialog>
  );
}
