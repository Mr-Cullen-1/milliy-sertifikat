import { Suspense } from 'react';
import { HomeSkeleton } from '@/components/home/home-skeleton';
import { HomeView } from '@/components/home/home-view';
import { PageShell } from '@/components/page-shell';
import { loadHomeData } from '@/lib/home/load.server';
import { getI18n } from '@/lib/i18n/server';
import { requireParticipant } from '@/lib/participant.server';

/**
 * O'quvchi bosh sahifasi (maket: Aplus-Student-UX/reference.html). Faqat o'qiydi: urinish yoki mashq yaratmaydi.
 * Tugallanmagan imtihon eslatmasi va server taymeri PageShell ichidagi ActiveAttemptReminder da (o'zgarmagan).
 */
async function HomeContent() {
  const [{ t, lang }, participant] = await Promise.all([getI18n(), requireParticipant('/')]);
  const raw = await loadHomeData(lang);
  return (
    <PageShell home={{ fullName: participant.fullName }}>
      <HomeView raw={raw} fullName={participant.fullName} t={t} lang={lang} />
    </PageShell>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}
