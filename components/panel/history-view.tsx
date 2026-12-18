import Link from 'next/link';
import type { ReactNode } from 'react';
import { Art } from '@/components/art';
import { ArrowRightIcon, ChartIcon, ChevronRightIcon, InfoIcon, RotateIcon } from '@/components/panel/icons';
import { ScoreLine, type ScorePoint } from '@/components/panel/score-line';
import { ButtonLink, PageHead, PageMain, Pill, card, cardSoft, focusRing } from '@/components/panel/ui';
import { formatScore } from '@/lib/format';
import type { Translate } from '@/lib/home/types';
import type { Lang } from '@/lib/i18n/config';

export interface HistoryRow {
  id: string;
  exam: string;
  dateText: string;
  score: number;
  level: string | null;
}

export interface WeakView {
  id: number;
  name: string;
  correct: number;
  total: number;
  pct: number;
}

export interface HistoryViewProps {
  t: Translate;
  lang: Lang;
  /** eski -> yangi */
  rows: HistoryRow[];
  chart: ScorePoint[];
  best: number;
  average: number;
  delta: number | null;
  weak: WeakView[];
  minTopicQuestions: number;
  /** Keyingi daraja chegarasi va unga yetishish izohi; eng yuqori darajada yoki chegaralar bo'lmasa null */
  goal: { target: number; note: ReactNode; progress: number } | null;
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 px-[clamp(14px,2vw,40px)] py-[clamp(12px,2.2vh,24px)]">
      <span className="text-[14.5px] font-[480] text-[#64617c]">{label}</span>
      <span className="flex items-baseline gap-1.5 text-[clamp(26px,3.6vh,36px)] leading-none font-[700] tracking-[-1.2px] text-[#1e1b39]">{children}</span>
    </div>
  );
}
const sub = 'text-[clamp(14px,1.9vh,18px)] font-[480] tracking-normal text-[#6c6b83]';
const cardTitle = 'text-[clamp(20px,2.6vh,25px)] leading-tight font-[680] tracking-[-.8px] text-[#1e1b39]';

/** /history: oxirgi natijalar (grafik, jadval), kuchsiz mavzular va keyingi maqsad. Faqat joriy o'quvchi ma'lumoti. */
export function HistoryView(p: HistoryViewProps) {
  const { t, lang } = p;
  const last = p.rows[p.rows.length - 1];
  const newest = [...p.rows].reverse();
  return (
    <PageMain>
      <PageHead
        title={t('history.heading')}
        lead={t('history.lead')}
        action={
          <ButtonLink href="/exams" kind="primary" className="min-h-12 px-6">
            {t('history.pickExam')}
            <ArrowRightIcon size={18} />
          </ButtonLink>
        }
      />

      <section aria-label={t('history.heading')} className={`${card} grid grid-cols-2 divide-[#eeeef5] max-md:[&>*:nth-child(n+3)]:border-t max-md:[&>*:nth-child(even)]:border-l md:grid-cols-4 md:divide-x`}>
        <Stat label={t('history.statDone')}>
          {p.rows.length}
          <span className={sub}>{t('history.unitCount', { n: '' }).trim()}</span>
        </Stat>
        <Stat label={t('history.statBest')}>
          {formatScore(p.best, lang)}
          <span className={sub}>/ 75</span>
        </Stat>
        <Stat label={t('history.statAvg')}>
          {formatScore(p.average, lang)}
          <span className={sub}>/ 75</span>
        </Stat>
        <Stat label={t('history.statLevel')}>
          {last.level ?? '—'}
          <span className={sub}>{t('history.approx')}</span>
        </Stat>
      </section>

      <div className="grid gap-[clamp(10px,2.2vh,24px)] xl:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)] xl:gap-6">
        <div className="flex min-w-0 flex-col gap-[clamp(10px,2.2vh,24px)] ">
          <section className={`${card} flex flex-col p-[clamp(16px,2.4vh,30px)] h-[clamp(260px,32vh,340px)]`} aria-label={t('history.dynamics')}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className={cardTitle}>{t('history.dynamics')}</h2>
              {p.delta !== null && p.delta !== 0 && (
                <Pill tone={p.delta > 0 ? 'success' : 'neutral'}>
                  <ChartIcon size={15} />
                  {t(p.delta > 0 ? 'history.deltaUp' : 'history.deltaDown', { n: formatScore(Math.abs(p.delta), lang) })}
                </Pill>
              )}
            </div>
            <div className="mt-2 min-h-0 flex-1">
              <ScoreLine points={p.chart} lang={lang} ariaLabel={t('history.chartAria')} />
            </div>
          </section>

          <section className={`${card} flex flex-col overflow-hidden`} aria-label={t('history.attemptsTitle')}>
            <div className="flex items-center justify-between gap-3 px-[clamp(16px,2.4vh,30px)] py-[clamp(12px,1.8vh,20px)]">
              <h2 className={cardTitle}>{t('history.attemptsTitle')}</h2>
              <span className="inline-flex items-center gap-2 text-[14.5px] font-[480] text-[#64617c]">
                <RotateIcon size={16} />
                {t('history.lastN', { n: p.rows.length })}
              </span>
            </div>
            <div className="hidden grid-cols-[1.2fr_1.2fr_1.2fr_1fr_auto] gap-x-4 border-y border-[#eeeef5] bg-[#faf9fd] px-[clamp(16px,2.4vh,30px)] py-2.5 text-[14px] font-[560] text-[#6c6b83] sm:grid">
              <span>{t('history.colVariant')}</span>
              <span>{t('history.colDate')}</span>
              <span>{t('history.colScore')}</span>
              <span>{t('history.colLevel')}</span>
              <span className="min-w-[84px]" />
            </div>
            <ol className="min-h-0 flex-1 divide-y divide-[#eeeef5] border-t border-[#eeeef5] sm:border-t-0 max-h-[min(60vh,560px)] overflow-y-auto">
              {newest.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/attempts/${r.id}/result`}
                    className={`grid min-h-[clamp(44px,5.2vh,60px)] grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 gap-y-0.5 px-[clamp(16px,2.4vh,30px)] py-2 hover:bg-[#faf9fe] sm:grid-cols-[1.2fr_1.2fr_1.2fr_1fr_auto] ${focusRing}`}
                  >
                    <span className="min-w-0 truncate text-[16px] font-[650] text-[#1e1b39]">
                      {r.exam}
                      <span className="block text-[13.5px] font-[480] text-[#64617c] sm:hidden">{r.dateText}</span>
                    </span>
                    <span className="hidden text-[15.5px] font-[480] text-[#1e1b39] sm:block">{r.dateText}</span>
                    <span className="text-[16px] font-[650] tabular-nums text-[#1e1b39]">
                      {formatScore(r.score, lang)} <span className="font-[480] text-[#6c6b83]">/ 75</span>
                    </span>
                    <span className="hidden sm:block">{r.level && <Pill tone="brand">{r.level}</Pill>}</span>
                    <span className="inline-flex min-w-[84px] items-center justify-end gap-1 text-[15px] font-[620] text-[#5332bc]">
                      <span className="max-sm:sr-only">{t('history.analysis')}</span>
                      <ChevronRightIcon size={16} />
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-[clamp(10px,2.2vh,24px)]">
          <section className={`${card} flex flex-col p-[clamp(16px,2.4vh,30px)]`} aria-label={t('history.reviewTitle')}>
            <h2 className={cardTitle}>{t('history.reviewTitle')}</h2>
            <p className="mt-1.5 text-[15px] leading-[1.45] font-[480] text-[#64617c]">{t('history.reviewLead', { n: p.minTopicQuestions })}</p>
            {p.weak.length === 0 ? (
              <p className="mt-4 text-[15.5px] font-[560] text-[#64617c]">{t('history.weakNone')}</p>
            ) : (
              <ul className="mt-[clamp(10px,2vh,20px)] flex flex-col gap-[clamp(10px,2vh,20px)]">
                {p.weak.map((w) => (
                  <li key={w.id}>
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 text-[16px] font-[620] text-[#1e1b39]">{w.name}</span>
                      <span className="shrink-0 text-[14.5px] font-[480] text-[#64617c]">{t('history.correctOf', { c: w.correct, n: w.total })}</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#ecebf4]" role="img" aria-label={`${w.pct}%`}>
                      <div className="h-full rounded-full bg-[#f4793a]" style={{ width: `${w.pct}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <ButtonLink href="/mistakes" kind="soft" className="mt-[clamp(12px,2.4vh,24px)] min-h-12 w-full">
              {t('history.openMistakes')}
              <ArrowRightIcon size={17} />
            </ButtonLink>
          </section>

          {p.goal && (
            <section className={`${cardSoft} relative overflow-hidden p-[clamp(16px,2.4vh,30px)]`} aria-label={t('history.goalTitle')}>
              <h2 className={cardTitle}>{t('history.goalTitle')}</h2>
              <p className="mt-2 flex items-baseline gap-2 text-[clamp(32px,4.6vh,46px)] leading-none font-[700] tracking-[-1.5px] text-[#1e1b39]">
                {formatScore(p.goal.target, lang)}
                <span className="text-[clamp(15px,2vh,19px)] font-[500] tracking-normal text-[#6c6b83]">{t('history.scoreMax')}</span>
              </p>
              <p className="mt-2 text-[15.5px] font-[480] text-[#64617c]">{p.goal.note}</p>
              <div className="mt-[clamp(10px,2vh,20px)] h-2.5 max-w-[78%] overflow-hidden rounded-full bg-white/70" role="img" aria-label={`${Math.round(p.goal.progress)}%`}>
                <div className="h-full rounded-full bg-[#7552dd]" style={{ width: `${Math.min(100, Math.max(0, p.goal.progress))}%` }} />
              </div>
              <Art name="trophy" width={80} className="pointer-events-none absolute top-4 right-5 hidden h-auto w-[clamp(56px,8vh,84px)] sm:block" />
            </section>
          )}

          <p className="flex items-start gap-3 rounded-3xl bg-[#f1f0f7] px-5 py-4 text-[14.5px] leading-[1.5] font-[480] text-[#64617c]">
            <InfoIcon size={19} className="mt-0.5 shrink-0" />
            {t('history.note')}
          </p>
        </div>
      </div>
    </PageMain>
  );
}
