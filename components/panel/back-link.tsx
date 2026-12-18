'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { focusRing } from '@/components/panel/ui';

/** "Orqaga": oldingi sahifaga qaytadi (shunda formada kiritilgan qiymatlar saqlanadi); tarix bo'lmasa fallback manzilga olib boradi. */
export function BackLink({ fallbackHref, children, className = '' }: { fallbackHref: string; children: ReactNode; className?: string }) {
  const router = useRouter();
  return (
    <Link
      href={fallbackHref}
      onClick={(e) => {
        if (window.history.length > 1 && document.referrer.startsWith(window.location.origin)) {
          e.preventDefault();
          router.back();
        }
      }}
      className={`${focusRing} ${className}`}
    >
      {children}
    </Link>
  );
}
