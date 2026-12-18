import { mathFormatV1 } from '@/config/exam-format.math-v1';
import { buildTrend, buildVariants } from '@/lib/home/derive';
import type { HomeRaw } from '@/lib/home/load.server';
import type { Translate } from '@/lib/home/types';
import type { Lang } from '@/lib/i18n/config';
import { Hero } from './hero';
import { Modules } from './modules';
import { ResultsCard } from './results-card';
import { ReviewCard } from './review-card';
import { VariantsCard } from './variants-card';

/** Bosh sahifa kontenti. Telefon va tor ekranda bir ustun: banner, variantlar, imtihon va mashq, takrorlash, natijalar (DOM tartibi). */
export function HomeView({ raw, fullName, t, lang }: { raw: HomeRaw; fullName: string; t: Translate; lang: Lang }) {
  const variants = buildVariants(raw.exams, raw.submitted, raw.active, {
    view: (v) => t('home.variantView', { v }),
    resume: (v) => t('home.variantResume', { v }),
    results: t('home.variantResults'),
  });
  const trend = buildTrend(raw.results, mathFormatV1.scoring.levels);
  const firstExam = raw.exams[0];

  return (
    <main id="main" className="mx-auto mt-5 grid w-full max-w-[2200px] flex-1 grid-cols-1 content-start gap-4 page-x lg:mt-[35px] lg:gap-6 xl:mt-[clamp(10px,2.6vh,35px)] xl:min-h-0 xl:grid-cols-[minmax(0,1fr)_clamp(445px,25vw,520px)] xl:grid-rows-[minmax(min-content,1.58fr)_minmax(min-content,1fr)_minmax(min-content,1.5fr)] xl:content-stretch xl:gap-x-[26px] xl:gap-y-[var(--gap)]">
      <div className="xl:col-start-1 xl:row-start-1 xl:min-h-0 [&>section]:h-full">
        <Hero fullName={fullName} practice={raw.practice} t={t} lang={lang} />
      </div>
      <div className="xl:col-start-2 xl:row-start-1 xl:min-h-0 [&>section]:h-full">
        <VariantsCard variants={variants} t={t} />
      </div>
      <div className="xl:col-start-1 xl:row-start-2 xl:min-h-0 [&>div]:h-full">
        <Modules t={t} />
      </div>
      <div className="xl:col-start-1 xl:row-start-3 xl:min-h-0 [&>section]:h-full">
        <ReviewCard review={raw.review} t={t} lang={lang} />
      </div>
      <div className="xl:col-start-2 xl:row-span-2 xl:row-start-2 xl:min-h-0 [&>section]:h-full">
        <ResultsCard trend={trend} firstExamHref={firstExam ? `/exams/${firstExam.id}` : '/exams'} t={t} lang={lang} />
      </div>
    </main>
  );
}
