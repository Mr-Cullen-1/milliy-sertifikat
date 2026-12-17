'use client';

import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';

const INTERACTIVE = 'a,button,input,select,textarea,label,summary,form,dialog';

/**
 * Butun qator bosiladigan jadval qatori. Ichidagi havola, tugma va maydonlar o'z ishini qiladi;
 * Ctrl/Cmd+bosish yangi yorliqda ochadi. Klaviatura: qatorga Tab bilan o'tiladi, Enter ochadi.
 * `selected` — yon panel ochiq qator (chapda aksent chiziq); `keepScroll` — ro'yxat ichida panelni almashtirishda sahifa sakramaydi.
 */
export function ClickRow({ href, children, className = '', selected = false, keepScroll = false }: { href: string; children: ReactNode; className?: string; selected?: boolean; keepScroll?: boolean }) {
  const router = useRouter();
  const go = () => router.push(href, keepScroll ? { scroll: false } : undefined);
  return (
    <tr
      tabIndex={0}
      aria-selected={selected || undefined}
      className={`cursor-pointer transition-colors hover:bg-accent-soft/50 focus-visible:bg-accent-soft/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${selected ? 'bg-accent-soft/70 shadow-[inset_3px_0_0_var(--color-accent)]' : ''} ${className}`}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest(INTERACTIVE)) return;
        if (e.metaKey || e.ctrlKey) window.open(href, '_blank');
        else go();
      }}
      onKeyDown={(e) => {
        // Faqat qatorning o'zida: ichidagi tugma/havola Enter'i o'ziga tegishli
        if (e.target !== e.currentTarget || e.key !== 'Enter') return;
        if (e.metaKey || e.ctrlKey) window.open(href, '_blank');
        else go();
      }}
    >
      {children}
    </tr>
  );
}
