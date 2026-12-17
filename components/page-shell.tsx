import { Suspense, type ReactNode } from 'react';
import { ActiveAttemptReminder } from '@/components/exam/active-attempt-reminder';
import { hasSession } from '@/lib/participant.server';
import { ProProvider } from '@/components/pro/pro-modal';
import { currentYear } from '@/lib/year';
import { BottomNav } from './bottom-nav';
import type { NavKey } from './nav-links';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

/**
 * Umumiy sahifa qobig'i: navbar + kontent + footer.
 * fit: katta ekranda sahifa viewport balandligiga sig'adi (scrollsiz), footer ixcham.
 * minimal: bo'limlar menyusisiz navbar (ro'yxatga olish, maxfiylik kabi sahifalar).
 */
export async function PageShell({
  children,
  active,
  minimal = false,
  fit = false,
}: {
  children: ReactNode;
  active?: NavKey;
  minimal?: boolean;
  fit?: boolean;
}) {
  const [year, signedIn] = await Promise.all([currentYear(), hasSession()]);
  return (
    <ProProvider>
      <div className={`flex min-h-dvh flex-col ${fit ? 'lg:h-dvh lg:overflow-hidden' : ''}`}>
        <SiteHeader minimal={minimal} active={active} signedIn={signedIn} />
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        <SiteFooter year={year} />
        {/* Telefon: pastki navigatsiya paneli kontentni yopib qo'ymasligi uchun bo'sh joy */}
        {!minimal && <div aria-hidden className="h-[calc(64px+env(safe-area-inset-bottom))] shrink-0 md:hidden" />}
      </div>
      {!minimal && <BottomNav active={active} />}
      {/* Tugallanmagan imtihon eslatmasi (Davom etish / Yakunlash); sahifani kutdirmaydi */}
      {!minimal && signedIn && (
        <Suspense fallback={null}>
          <ActiveAttemptReminder />
        </Suspense>
      )}
    </ProProvider>
  );
}
