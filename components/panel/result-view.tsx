import type { ReactNode } from 'react';
import { Art } from '@/components/art';
import { ReviewGrid, type ReviewItem } from '@/components/exam/review-grid';
import { ArrowRightIcon, CalculatorIcon, ClockIcon, FileIcon, InfoIcon } from '@/components/panel/icons';
import { PageHead, PageMain, ButtonLink, card, cardSoft, Pill } from '@/components/panel/ui';
import { formatScore } from '@/lib/format';
import type { Lang } from '@/lib/i18n/config';
import type { Translate } from '@/lib/home/types';

export interface ResultBlockRow {
  id: number;
  label: string;
  correct: number;
  total: number;
}

export interface ResultViewProps {
  t: Translate;
  lang: Lang;
  title: string;
  dateText: string;
  scaled: number;
  level: string | null;
  raw: number;
  maxRaw: number;
  correct: number;
  timedOut: boolean;
  blocks: ResultBlockRow[];
  /** Keyingi daraja yoki eng yuqori daraja izohi (matn tayyor); chegaralar bo'lmasa null. */
  levelNote: ReactNode | null;
  dtmHref: string;
  reviewItems: ReviewItem[];
  savedIds: string[];
  autoReview: boolean;
}

/** /attempts/[id]/result: taxminiy ball, daraja, xom ball, savollar tahlili va bo'limlar kesimi (faqat server natijani ko'rishga ruxsat berganda). */
export function ResultView(p: ResultViewProps) {
  const { t, lang } = p;
  return (
    <PageMain className="xl:min-h-0 xl:flex-1">
      <PageHead
        title={t('result.heading')}
        lead={`${p.title} · ${t('common.appName').split(' · ')[1] ?? ''}`}
        action={
          <div className="flex flex-wrap gap-3">
            <ButtonLink href={p.dtmHref} kind="outline">
              <CalculatorIcon size={18} />
              {t('result.toDtmShort')}
            </ButtonLink>
            <ButtonLink href="/exams" kind="soft">
              {t('exams.heading')}
              <ArrowRightIcon size={18} />
            </ButtonLink>
          </div>
        }
      />

      <section aria-label={t('result.overall')} className={`${cardSoft} relative flex flex-wrap items-center justify-between gap-x-8 gap-y-4 overflow-hidden px-[clamp(20px,2.4vw,46px)] py-[clamp(14px,2.4vh,28px)]`}>
        <div className="min-w-0 flex-1 basis-[300px]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="rounded-[11px] bg-white px-3.5 py-1.5 text-[15px] font-[650] text-[#5332bc]">{t('result.scoreBadge')}</span>
            {p.dateText && <span className="inline-flex items-center gap-2 text-[15.5px] font-[500] text-[#64617c]"><ClockIcon size={17} />{p.dateText}</span>}
          </div>
          <div className="mt-[clamp(6px,1.4vh,16px)] flex flex-wrap items-end gap-x-3 gap-y-2">
            <p className="flex items-end gap-2 leading-none">
              <span className="text-[clamp(44px,6.4vh,68px)] font-[700] tracking-[-3px] text-[#1e1b39]">{formatScore(p.scaled, lang)}</span>
              <span className="pb-1.5 text-[clamp(20px,3vh,30px)] font-[500] text-[#6c6b83]">/ 75</span>
            </p>
            {p.level ? (
              <Pill tone="brand" className="mb-2 bg-white px-3.5 py-1.5 text-[15px]">
                {t('result.levelBadge', { level: p.level })}
              </Pill>
            ) : (
              <span className="mb-2 text-[14.5px] font-[560] text-[#64617c]">{t('result.noLevel')}</span>
            )}
          </div>
          <p className="mt-3 text-[clamp(15px,2.2vh,19px)] font-[480] tracking-[-.3px] text-[#64617c]">
            {t('result.rawLine', { correct: p.correct, raw: formatScore(p.raw, lang), max: formatScore(p.maxRaw, lang) })}
          </p>
          {p.timedOut && <p className="mt-2 text-[14.5px] font-[620] text-[#5332bc]">{t('result.timeout')}</p>}
        </div>
        <div className="flex items-center gap-[clamp(16px,2.6vw,48px)]">
          <ButtonLink href="/mistakes" kind="primary" className="min-h-12 px-6">
            <FileIcon size={18} />
            {t('result.toMistakes')}
          </ButtonLink>
          <Art name="trophy" width={150} className="hidden shrink-0 drop-shadow-[0_8px_8px_rgba(38,24,110,0.16)] sm:block sm:h-auto sm:w-[clamp(90px,11vh,140px)]" />
        </div>
      </section>

      <div className="grid gap-[clamp(10px,2.2vh,24px)] xl:min-h-0 xl:flex-1 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] xl:gap-6">
        <section className={`${card} flex min-w-0 flex-col p-[clamp(16px,2.4vh,30px)] xl:min-h-0`} aria-label={t('result.review')}>
          <ReviewGrid compact items={p.reviewItems} autoOpen={p.autoReview} savedIds={p.savedIds} />
        </section>

        <section className={`${card} flex min-w-0 flex-col p-[clamp(16px,2.4vh,30px)] xl:min-h-0`} aria-label={t('result.byBlock')}>
          <h2 className="text-[clamp(20px,2.6vh,25px)] leading-tight font-[680] tracking-[-.8px] text-[#1e1b39]">{t('result.byBlock')}</h2>
          <p className="mt-1 text-[14.5px] font-[480] text-[#64617c]">{t('result.byBlockSub')}</p>
          <ul className="mt-[clamp(8px,2vh,22px)] flex flex-col gap-[clamp(10px,2.2vh,20px)]">
            {p.blocks.map((b) => {
              const pct = b.total > 0 ? Math.round((b.correct / b.total) * 100) : 0;
              const strong = pct >= 70;
              return (
                <li key={b.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto]">
                  <span className="text-[15.5px] font-[520] text-[#1e1b39]">{b.label}</span>
                  <span className="order-3 col-span-2 h-2 overflow-hidden rounded-full bg-[#ecebf4] sm:order-none sm:col-span-1" role="img" aria-label={`${pct}%`}>
                    <span className={`block h-full rounded-full ${strong ? 'bg-[#7b57e6]' : 'bg-[#f4793a]'}`} style={{ width: `${pct}%` }} />
                  </span>
                  <span className="text-right text-[15.5px] font-[650] tabular-nums text-[#1e1b39]">
                    {b.correct} / {b.total}
                  </span>
                </li>
              );
            })}
          </ul>
          {p.levelNote && (
            <p className="mt-auto flex items-center gap-3 rounded-2xl bg-[#f0ebff] px-4 py-3.5 text-[15px] font-[480] text-[#5332bc] max-xl:mt-5 xl:mt-4">
              <InfoIcon size={19} className="shrink-0" />
              <span>{p.levelNote}</span>
            </p>
          )}
        </section>
      </div>
    </PageMain>
  );
}
