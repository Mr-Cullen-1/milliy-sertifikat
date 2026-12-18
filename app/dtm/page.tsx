import { DtmCalculator } from '@/components/dtm/calculator';
import { PageShell } from '@/components/page-shell';
import { ChartIcon } from '@/components/panel/icons';
import { ButtonLink, PageHead, PageMain } from '@/components/panel/ui';
import { levelMinScore } from '@/lib/dtm';
import { getI18n } from '@/lib/i18n/server';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/page-skeleton';

const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : undefined);

async function DtmPageContent({ searchParams }: PageProps<'/dtm'>) {
  const [{ t }, params] = await Promise.all([getI18n(), searchParams]);

  // Natija sahifasidan keladigan ?score=62.4&level=B+ (tekshiriladi, aks holda e'tiborsiz)
  const rawScore = one(params.score);
  const score = rawScore !== undefined && /^\d{1,2}(\.\d+)?$/.test(rawScore) && Number(rawScore) <= 75 ? Number(rawScore) : undefined;
  const rawLevel = one(params.level);
  const level = rawLevel && levelMinScore(rawLevel) !== undefined ? rawLevel : undefined;

  return (
    <PageShell active="dtm">
      <PageMain>
        <PageHead
          title={t('dtm.title')}
          lead={t('dtm.lead')}
          action={
            <ButtonLink href="/history" kind="outline" className="min-h-12 px-6">
              <ChartIcon size={18} />
              {t('dtm.toHistory')}
            </ButtonLink>
          }
        />
        <DtmCalculator initialScore={score} initialLevel={level} />
      </PageMain>
    </PageShell>
  );
}

// Kontent URL ma'lumotiga (params/searchParams) bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function DtmPage(props: Parameters<typeof DtmPageContent>[0]) {
  return (
    <Suspense fallback={<PageSkeleton active="dtm" />}>
      <DtmPageContent {...props} />
    </Suspense>
  );
}
