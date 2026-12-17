'use client';

import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';

const INTERACTIVE = 'a,button,input,select,textarea,label,summary,form,dialog';

/**
 * Butun qator bosiladigan jadval qatori. Ichidagi havola, tugma va maydonlar o'z ishini qiladi;
 * Ctrl/Cmd+bosish yangi yorliqda ochadi. Klaviatura: qatorga Tab bilan o'tiladi, Enter ochadi.
 */
export function ClickRow({ href, children, className = '' }: { href: string; children: ReactNode; className?: string }) {
  const router = useRouter();
  return (
    <tr
      tabIndex={0}
      className={`cursor-pointer transition-colors hover:bg-accent-soft/50 focus-visible:bg-accent-soft/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${className}`}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest(INTERACTIVE)) return;
        if (e.metaKey || e.ctrlKey) window.open(href, '_blank');
        else router.push(href);
      }}
      onKeyDown={(e) => {
        // Faqat qatorning o'zida: ichidagi tugma/havola Enter'i o'ziga tegishli
        if (e.target !== e.currentTarget || e.key !== 'Enter') return;
        if (e.metaKey || e.ctrlKey) window.open(href, '_blank');
        else router.push(href);
      }}
    >
      {children}
    </tr>
  );
}
