import { ReviewGrid, type ReviewItem } from '@/components/exam/review-grid';
import { RotateIcon, InfoIcon } from '@/components/panel/icons';
import { ButtonLink, PageHead, PageMain, card } from '@/components/panel/ui';
import type { Translate } from '@/lib/home/types';

export interface PracticeResultViewProps {
  t: Translate;
  /** "Planimetriya · Oddiy mashq · O'rta" */
  subtitle: string;
  correct: number;
  total: number;
  wrong: number;
  empty: number;
  reviewItems: ReviewItem[];
  savedIds: string[];
}

function Donut({ pct, label, sub }: { pct: number; label: string; sub: string }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative mx-auto aspect-square w-[clamp(150px,25vh,240px)]" role="img" aria-label={`${label} ${sub}`}>
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
        <circle cx="60" cy="60" r={r} fill="none" stroke="#e8e3fa" strokeWidth="12" />
        <circle cx="60" cy="60" r={r} fill="none" stroke="#7552dd" strokeWidth="12" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[clamp(32px,5.4vh,50px)] leading-none font-[700] tracking-[-2px] text-[#1e1b39]">{label}</span>
        <span className="mt-1.5 text-[clamp(13px,1.8vh,16px)] font-[500] text-[#6c6b83]">{sub}</span>
      </div>
    </div>
  );
}

/** /practice/[id]/result: yakunlangan mashq natijasi, xato va javobsiz savollar, jadvaldan tahlilga o'tish. */
export function PracticeResultView(p: PracticeResultViewProps) {
  const { t } = p;
  const pct = p.total > 0 ? Math.round((p.correct / p.total) * 100) : 0;
  const headline = pct >= 80 ? t('practice.resGood') : pct >= 50 ? t('practice.resMid') : t('practice.resLow');
  const problems = p.reviewItems.filter((i) => i.status !== 'ok').map((i) => i.position);
  const rows: [string, number, string][] = [
    [t('practice.resOk'), p.correct, 'text-[#137b5d]'],
    [t('practice.resWrong'), p.wrong, 'text-[#b8402b]'],
    [t('practice.resEmpty'), p.empty, 'text-[#1e1b39]'],
  ];
  return (
    <PageMain className="xl:min-h-0 xl:flex-1">
      <PageHead
        title={t('practice.resHeading')}
        lead={p.subtitle}
        action={
          <ButtonLink href="/practice" kind="primary" className="min-h-12 px-6">
            <RotateIcon size={18} />
            {t('practice.again')}
          </ButtonLink>
        }
      />
      <div className="grid gap-[clamp(10px,2.2vh,24px)] xl:min-h-0 xl:flex-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,2.35fr)] xl:items-start xl:gap-6">
        <div className="flex min-w-0 flex-col gap-[clamp(10px,2.2vh,24px)]">
          <section className={`${card} p-[clamp(18px,2.6vh,32px)]`} aria-label={t('practice.resHeading')}>
            <Donut pct={pct} label={`${pct}%`} sub={t('practice.resOfTotal', { c: p.correct, n: p.total })} />
            <h2 className="mt-[clamp(10px,2.4vh,24px)] text-center text-[clamp(20px,2.8vh,26px)] font-[700] tracking-[-.8px] text-[#1e1b39]">{headline}</h2>
            <p className="mx-auto mt-2 max-w-[320px] text-center text-[16px] leading-[1.5] font-[480] text-[#64617c]">
              {p.wrong + p.empty > 0 ? t('practice.resNextWrong', { n: p.wrong + p.empty }) : t('practice.resNextAllOk')}
            </p>
            <dl className="mt-[clamp(10px,2.4vh,24px)] flex flex-col gap-[clamp(8px,1.8vh,18px)] border-t border-[#eeeef5] pt-[clamp(10px,2.2vh,22px)]">
              {rows.map(([label, n, tone]) => (
                <div key={label} className="flex items-center justify-between gap-3 text-[16px]">
                  <dt className="font-[480] text-[#64617c]">{label}</dt>
                  <dd className={`font-[680] tabular-nums ${tone}`}>{t('practice.resNum', { n })}</dd>
                </div>
              ))}
            </dl>
          </section>
          {problems.length > 0 && (
            <p className="flex items-start gap-3 rounded-3xl bg-[#fff1e8] px-5 py-4 text-[15.5px] leading-[1.5] font-[480] text-[#b3470d]">
              <InfoIcon size={20} className="mt-0.5 shrink-0" />
              <span>{t('practice.resTip', { list: problems.join(', ') })}</span>
            </p>
          )}
        </div>
        <section className={`${card} flex min-w-0 flex-col overflow-hidden xl:max-h-full xl:min-h-0`} aria-label={t('result.review')}>
          <ReviewGrid table items={p.reviewItems} savedIds={p.savedIds} />
        </section>
      </div>
    </PageMain>
  );
}
