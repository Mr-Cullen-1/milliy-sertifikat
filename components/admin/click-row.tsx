'use client';

import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';

/** Butun qator bosiladigan jadval qatori. Ichidagi havola, tugma va maydonlar o'z ishini qiladi; Ctrl/Cmd+bosish yangi yorliqda ochadi. */
export function ClickRow({ href, children, className = '' }: { href: string; children: ReactNode; className?: string }) {
  const router = useRouter();
  return (
    <tr
      className={`cursor-pointer transition-colors hover:bg-accent-soft/50 ${className}`}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('a,button,input,select,textarea,label,summary,form,dialog')) return;
        if (e.metaKey || e.ctrlKey) window.open(href, '_blank');
        else router.push(href);
      }}
    >
      {children}
    </tr>
  );
}
