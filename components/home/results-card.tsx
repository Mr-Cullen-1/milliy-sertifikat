import Link from 'next/link';
import { mathFormatV1 } from '@/config/exam-format.math-v1';
import { formatScore } from '@/lib/format';
import { shortDate } from '@/lib/home/dates';
import type { TrendView } from '@/lib/home/derive';
import { bold, pluralKey } from '@/lib/home/text';
import type { Translate } from '@/lib/home/types';
import type { Lang } from '@/lib/i18n/config';
import { ChevronRightIcon, MinusIcon, TargetIcon, TrendingDownIcon, TrendingUpIcon } from './icons';
import { Rich } from './rich';
import { ScoreTrend } from './score-trend';

const { levels, scale } = mathFormatV1.scoring;
const MAX_SCORE = scale[scale.length - 1][1];
const TOP_LEVEL = [...levels].sort((a, b) => b.min - a.min)[0]?.code ?? '';

/** O'ng pastki karta: so'nggi taxminiy ball, daraja, o'zgarish, grafik va keyingi daraja. Tarix bo'sh bo'lsa birinchi sinovga yo'naltiradi. */
export function ResultsCard({ trend, firstExamHref, t, lang }: { trend: TrendView | null; firstExamHref: string; t: Translate; lang: Lang }) {
  const points = (n: number) => t(`home.p${pluralKey(lang, n)}`, { n: formatScore(n, lang) });
  return (
    <section
      aria-labelledby="home-results-title"
      className="flex flex-col rounded-3xl border border-[#e7e7f0] bg-white px-5 py-6 shadow-[0_4px_14px_-9px_#28224f18,0_2px_3px_-2px_#28224f08] sm:px-[29px] sm:py-[27px] xl:min-h-0 xl:py-[clamp(14px,2.7vh,27px)]"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="home-results-title" className="text-[23px] leading-[1.23] font-[680] tracking-[-.8px]">
          {t('nav.history')}
        </h2>
        {trend && (
          <Link href="/history" className="-my-2 inline-flex items-center gap-1.5 rounded py-2 text-[14px] font-[620] text-[#5a36cb] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6041ce]">
            {t('home.all')}
            <ChevronRightIcon size={16} />
          </Link>
        )}
      </div>

      {trend ? <Filled trend={trend} points={points} t={t} lang={lang} /> : <Empty href={firstExamHref} t={t} />}
    </section>
  );
}

function Filled({ trend, points, t, lang }: { trend: TrendView; points: (n: number) => string; t: Translate; lang: Lang }) {
  const { last, delta, next, atTop } = trend;
  const list = trend.points.map((p) => `${shortDate(p.submittedAt, lang)}: ${formatScore(p.score, lang)}`).join(', ');
  const sign = delta === null || delta === 0 ? null : delta > 0 ? 'up' : 'down';

  return (
    <>
      <p className="mt-[25px] text-[14px] font-[460] text-[#6c6b83] xl:mt-[clamp(8px,2.5vh,25px)]">{t('home.lastExam')}</p>
      <div className="mt-[3px] flex flex-wrap items-center gap-x-3.5 gap-y-1">
        <p className="m-0">
          <strong className="text-[36px] font-[725] tracking-[-1.8px] xl:text-[clamp(28px,3.6vh,36px)]">{formatScore(last.score, lang)}</strong>
          <small className="text-[18px] font-[550] text-[#827e99]"> / {MAX_SCORE}</small>
        </p>
        {last.level && <span className="inline-flex items-center justify-center rounded-[9px] bg-[#f0ebff] px-[11px] py-[5px] text-[15px] font-[715] text-[#6341bf]">{last.level}</span>}
        {delta !== null && (
          <span
            className={`ml-auto flex items-center gap-1 text-[14px] font-[620] ${sign === 'up' ? 'text-[#16845f]' : sign === 'down' ? 'text-[#b8402b]' : 'text-[#6c6b83]'}`}
          >
            {sign === 'up' ? <TrendingUpIcon size={18} /> : sign === 'down' ? <TrendingDownIcon size={18} /> : <MinusIcon size={18} />}
            {sign === null ? t('home.deltaSame') : `${sign === 'up' ? '+' : '−'}${points(Math.abs(delta))}`}
          </span>
        )}
      </div>

      <div className="mx-auto mt-[17px] mb-[25px] w-full max-w-[520px] xl:mt-[clamp(6px,1.7vh,17px)] xl:mb-[clamp(6px,2.5vh,25px)] xl:relative xl:min-h-[84px] xl:flex-[1_1_84px]">
        <ScoreTrend points={trend.points} max={MAX_SCORE} lang={lang} ariaLabel={t('home.chartAria', { list })} />
      </div>

      {(next || atTop) && (
        <p className="flex items-center gap-2.5 rounded-[14px] bg-[#f4f0ff] px-4 py-[15px] text-[14.5px] xl:py-[clamp(9px,1.5vh,15px)] font-[510] tracking-[-.2px] text-[#52369a]">
          <TargetIcon size={22} className="shrink-0" />
          <span>
            {next ? <Rich text={t('home.toLevel', { level: next.code, left: bold(points(next.left)) })} boldClassName="font-bold" /> : t('home.atTop', { level: last.level ?? TOP_LEVEL })}
          </span>
        </p>
      )}
    </>
  );
}

function Empty({ href, t }: { href: string; t: Translate }) {
  return (
    <div className="mt-[25px] flex flex-col items-start gap-5 rounded-[18px] xl:mt-[clamp(10px,2.5vh,25px)] bg-[#f4f0ff] px-5 py-6">
      <p className="text-[16px] leading-[1.5] font-[510] text-[#52369a]">{t('home.resultsEmpty')}</p>
      <Link
        href={href}
        className="inline-flex h-[50px] items-center justify-center rounded-[14px] bg-[linear-gradient(175deg,#ff6732,#f44b18)] px-[22px] text-[16px] font-[640] tracking-[-.35px] text-white shadow-[0_3px_0_#d54412,0_9px_17px_-10px_#d1401499] transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6041ce]"
      >
        {t('home.resultsFirst')}
      </Link>
    </div>
  );
}
 
