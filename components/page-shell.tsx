import { Suspense, type ReactNode } from 'react';
import { ActiveAttemptReminder } from '@/components/exam/active-attempt-reminder';
import { hasSession } from '@/lib/participant.server';
import { ProProvider } from '@/components/pro/pro-modal';
import { currentYear } from '@/lib/year';
import { HomeFooter } from './home/home-footer';
import { HomeHeader } from './home/home-header';
import { getI18n } from '@/lib/i18n/server';
import { BottomNav } from './bottom-nav';
import type { NavKey } from './nav-links';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

/**
 * Umumiy sahifa qobig'i: navbar + kontent + footer.
 * fit: katta ekranda sahifa viewport balandligiga sig'adi (scrollsiz), footer ixcham.
 * minimal: bo'limlar menyusisiz navbar (ro'yxatga olish, maxfiylik kabi sahifalar).
 * home: faqat bosh sahifa (/): maketdagi alohida navbar va footer (components/home/); qolgan sahifalar eski qobiqda qoladi.
 */
export async function PageShell({
  children,
  active,
  minimal = false,
  fit = false,
  home,
}: {
  children: ReactNode;
  active?: NavKey;
  minimal?: boolean;
  fit?: boolean;
  home?: { fullName: string };
}) {
  const [year, signedIn] = await Promise.all([currentYear(), hasSession()]);
  if (home) {
    const { t } = await getI18n();
    return (
      <ProProvider>
        <div className="home-root flex min-h-dvh flex-col bg-[#f6f7fb] xl:h-dvh xl:min-h-[640px]">
          <HomeHeader fullName={home.fullName} />
          {children}
          <HomeFooter t={t} year={year} />
          {/* Telefon va planshet: pastki navigatsiya paneli kontentni yopib qo'ymasligi uchun bo'sh joy */}
          <div aria-hidden className="h-[calc(64px+env(safe-area-inset-bottom))] shrink-0 lg:hidden" />
        </div>
        <BottomNav below="lg" />
        {signedIn && (
          <Suspense fallback={null}>
            <ActiveAttemptReminder />
          </Suspense>
        )}
      </ProProvider>
    );
  }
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
