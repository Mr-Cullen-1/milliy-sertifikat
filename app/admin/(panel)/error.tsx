'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { btn, EmptyState } from '@/components/admin/ui';

/** Panel sahifasida kutilmagan xato: yon menyu va qobiq saqlanadi, faqat kontent o'rni xato holatini ko'rsatadi. */
export default function AdminPanelError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <EmptyState
      title="Sahifani yuklab bo‘lmadi"
      hint={
        <>
          Vaqtinchalik xato bo&apos;lishi mumkin: qayta urinib ko&apos;ring. Takrorlansa, ma&apos;lumotlar bazasidagi migratsiya qo&apos;llanganini tekshiring.
          {error.digest && <span className="mt-1 block text-[12px] text-faint">Xato kodi: {error.digest}</span>}
        </>
      }
      action={
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" onClick={reset} className={btn('primary')}>
            Qayta urinish
          </button>
          <Link href="/admin" className={btn('secondary')}>
            Boshqaruvga qaytish
          </Link>
        </div>
      }
    />
  );
}
