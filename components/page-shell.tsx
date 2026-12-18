import { Suspense, type ReactNode } from 'react';
import { ActiveAttemptReminder } from '@/components/exam/active-attempt-reminder';
import { getParticipant } from '@/lib/participant.server';
import { ProProvider } from '@/components/pro/pro-modal';
import { currentYear } from '@/lib/year';
import { HomeFooter } from './home/home-footer';
import { HomeHeader, type HeaderKey } from './home/home-header';
import { getI18n } from '@/lib/i18n/server';
import { BottomNav } from './bottom-nav';

/**
 * Umumiy sahifa qobig'i (bosh sahifa va barcha ichki sahifalar): oq navbar + kontent + footer (maket: Aplus-Student-UX).
 * Mock va mashq test oynalari bu qobiqdan foydalanmaydi.
 * active: navbardagi faol bo'lim. minimal: bo'limlarsiz navbar (kirish/ro'yxatga olish, maxfiylik, 404).
 * fit: katta ekranda sahifa viewport balandligiga sig'adi (bosh sahifa).
 * fullName: berilsa, ishtirokchi ma'lumoti qayta so'ralmaydi.
 */
export async function PageShell({
  children,
  active = 'home',
  minimal = false,
  fit = false,
  fullName,
}: {
  children: ReactNode;
  active?: HeaderKey | null;
  minimal?: boolean;
  fit?: boolean;
  fullName?: string;
}) {
  const [{ t }, year] = await Promise.all([getI18n(), currentYear()]);
  const name = minimal ? undefined : (fullName ?? (await getParticipant())?.fullName);
  const nav = name !== undefined && name !== '' ? name : undefined;
  return (
    <ProProvider>
      <div className={`home-root flex min-h-dvh flex-col bg-[#f6f7fb] ${fit ? 'xl:h-dvh xl:min-h-[640px]' : ''}`}>
        <HomeHeader fullName={nav} active={active} />
        {children}
        <HomeFooter t={t} year={year} />
        {/* Telefon va planshet: pastki navigatsiya paneli kontentni yopib qo'ymasligi uchun bo'sh joy */}
        {nav !== undefined && <div aria-hidden className="h-[calc(64px+env(safe-area-inset-bottom))] shrink-0 lg:hidden" />}
      </div>
      {nav !== undefined && <BottomNav below="lg" active={active === 'home' || active === null ? undefined : active} />}
      {nav !== undefined && (
        <Suspense fallback={null}>
          <ActiveAttemptReminder />
        </Suspense>
      )}
    </ProProvider>
  );
}
