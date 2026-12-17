'use client';

import Link from 'next/link';
import { useRef, type ReactNode } from 'react';
import { ICONS } from './icons';

/**
 * Ro'yxat filtri: GET shakli, URLda saqlanadi. Tanlov (select/sana/belgi) o'zgarishi darrov qo'llanadi,
 * matn maydonida Enter bosiladi: alohida «Qo'llash» tugmasi yo'q. `keep` - formada ko'rinmaydigan, lekin saqlanadigan
 * parametrlar (tab, tartib). Sahifa raqami va tanlangan qator filtr o'zgarganda tashlab yuboriladi.
 */
export function FilterForm({ basePath, keep = {}, clearHref, hasActive, children }: { basePath: string; keep?: Record<string, string | undefined>; clearHref?: string; hasActive: boolean; children: ReactNode }) {
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={ref}
      method="get"
      action={basePath}
      onChange={(e) => {
        const t = e.target as HTMLElement;
        if (t instanceof HTMLSelectElement || (t instanceof HTMLInputElement && (t.type === 'date' || t.type === 'checkbox'))) ref.current?.requestSubmit();
      }}
      className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4"
    >
      {Object.entries(keep).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      {children}
      <button type="submit" className="sr-only">
        Qo‘llash
      </button>
      {hasActive && (
        <Link href={clearHref ?? basePath} className="ml-auto inline-flex items-center gap-1.5 text-[14px] font-bold text-accent hover:underline">
          Filtrlarni tozalash <ICONS.refresh width={16} height={16} />
        </Link>
      )}
    </form>
  );
}
