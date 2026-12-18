'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useLang, useT } from '@/components/i18n/provider';
import { formatScore } from '@/lib/format';
import type { ExamCard, ExamsView } from '@/lib/panel/exams';
import { ArrowRightIcon, ChartIcon, CheckCircleIcon, ClockIcon, LayersIcon, ListChecksIcon, RotateIcon } from './icons';
import { btnOutline, btnPrimary, btnSoft, card, Pill } from './ui';

type Tab = 'all' | 'done' | 'new';

/** /exams: umumiy progress, tablar (Barchasi / Topshirilgan / Boshlanmagan) va variant kartalari. Ma'lumot serverdan tayyor keladi. */
export function ExamsBoard({ view, maxScore, questions }: { view: ExamsView; maxScore: number; questions: number }) {
  const t = useT();
  const lang = useLang();
  const [tab, setTab] = useState<Tab>('all');
  const doneCards = view.cards.filter((c) => c.done);
  const newCards = view.cards.filter((c) => !c.done);
  const shown = tab === 'all' ? view.cards : tab === 'done' ? doneCards : newCards;
  const tabs: { key: Tab; label: string; n: number }[] = [
    { key: 'all', label: t('exams.tabAll'), n: view.cards.length },
    { key: 'done', label: t('exams.tabDone'), n: doneCards.length },
    { key: 'new', label: t('exams.tabNew'), n: newCards.length },
  ];

  return (
    <>
      {view.total > 0 && (
        <section aria-labelledby="exams-progress" className="flex flex-wrap items-center gap-x-8 gap-y-4 rounded-3xl border border-[#e4defe] bg-[linear-gradient(106deg,#f0edff,#ebe6ff_60%,#e8e1ff)] px-5 py-[clamp(10px,2.2vh,26px)] sm:px-8">
          <span className="grid size-[clamp(38px,5vh,54px)] shrink-0 place-items-center rounded-2xl bg-white/70 text-[#6041ce]">
            <LayersIcon size={26} />
          </span>
          <div className="min-w-0 flex-1 basis-60">
            <h2 id="exams-progress" className="text-[clamp(17px,2.3vh,22px)] leading-tight font-[680] tracking-[-.5px]">
              {t('exams.progress', { done: view.doneCount, total: view.total })}
            </h2>
            <p className="mt-1 text-[15px] text-[#64617c]">{t('exams.progressNote')}</p>
          </div>
          <div className="flex w-full items-center gap-4 sm:w-[clamp(260px,28vw,420px)]">
            <div
              role="progressbar"
              aria-label={t('exams.progress', { done: view.doneCount, total: view.total })}
              aria-valuemin={0}
              aria-valuemax={view.total}
              aria-valuenow={view.doneCount}
              className="h-2 flex-1 overflow-hidden rounded-full bg-white/80"
            >
              <span className="block h-full rounded-full bg-[#6b46d8]" style={{ width: `${view.percent}%` }} />
            </div>
            <b className="text-[21px] font-[680] tabular-nums">{view.percent}%</b>
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label={t('exams.heading')} className="flex w-full max-w-full gap-1 overflow-x-auto rounded-2xl bg-[#efeef8] p-1.5 sm:inline-flex sm:w-auto">
          {tabs.map((x) => (
            <button
              key={x.key}
              type="button"
              role="tab"
              aria-selected={tab === x.key}
              onClick={() => setTab(x.key)}
              className={`min-h-10 flex-1 rounded-xl px-2 text-[13.5px] font-[620] whitespace-nowrap transition sm:flex-none sm:px-4 sm:text-[15px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6041ce] ${
                tab === x.key ? 'bg-white text-[#5632c5] shadow-sm' : 'text-[#6c6b83] hover:text-[#1e1b39]'
              }`}
            >
              {x.label} · {x.n}
            </button>
          ))}
        </div>
        <p className="flex items-center gap-2 text-[14.5px] text-[#6c6b83]">
          <InfoDot />
          {t('exams.approxNote')}
        </p>
      </div>

      {shown.length === 0 ? (
        <p className={`${card} p-6 text-[16px] text-[#64617c]`}>{t('exams.emptyTab')}</p>
      ) : (
        <ul role="tabpanel" className="grid grid-cols-1 gap-[clamp(10px,2vh,24px)] md:grid-cols-2 xl:grid-cols-3 min-[1900px]:grid-cols-4 xl:gap-6">
          {shown.map((c) => (
            <li key={c.id} className="flex">
              <ExamCardView c={c} maxScore={maxScore} questions={questions} lang={lang} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function InfoDot() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M12 16v-4M12 8h.01" />
    </svg>
  );
}

function ExamCardView({ c, maxScore, questions, lang }: { c: ExamCard; maxScore: number; questions: number; lang: ReturnType<typeof useLang> }) {
  const t = useT();
  const highlight = c.state === 'next' || c.state === 'active';
  const tone =
    c.state === 'done' ? 'bg-[#e8f8f1] text-[#137b5d]' : c.state === 'next' || c.state === 'active' ? 'bg-[#f0ebff] text-[#5a36cb]' : 'bg-[#f1f0f7] text-[#7a7790]';
  const pill =
    c.state === 'active' ? (
      <Pill tone="brand">{t('exams.stActive')}</Pill>
    ) : c.state === 'next' ? (
      <Pill tone="brand">
        <ArrowRightIcon size={14} />
        {t('exams.stNext')}
      </Pill>
    ) : c.state === 'done' ? (
      <Pill tone="success">
        <CheckCircleIcon size={15} />
        {t('exams.stDone')}
      </Pill>
    ) : (
      <Pill tone="neutral">{t('exams.stNew')}</Pill>
    );
  const score = c.last ? (c.last.score === null ? '—' : formatScore(c.last.score, lang)) : null;

  return (
    <article className={`${card} flex w-full flex-col gap-[clamp(8px,1.9vh,22px)] p-[clamp(12px,2.3vh,28px)] ${highlight ? 'border-[#8764ed] shadow-[0_0_0_1px_#8764ed33,0_8px_20px_-12px_#6a4ad088]' : ''}`}>
      <div className="flex items-center gap-3">
        <span className={`grid size-[clamp(38px,4.9vh,52px)] shrink-0 place-items-center rounded-2xl text-[clamp(19px,2.6vh,26px)] font-[700] ${tone}`}>{c.label}</span>
        <h3 className="min-w-0 flex-1 truncate text-[clamp(18px,2.3vh,21px)] font-[660] tracking-[-.4px]" title={c.title}>
          {c.title}
        </h3>
        {pill}
      </div>
      <div className="flex items-center justify-between gap-3 text-[15.5px] text-[#64617c]">
        <span className="flex items-center gap-2">
          <ListChecksIcon size={19} />
          {t('exams.questions', { n: questions })}
        </span>
        <span className="flex items-center gap-2">
          <ClockIcon size={19} />
          {t('exams.minutes', { n: c.minutes })}
        </span>
      </div>
      <hr className="border-[#eceaf4]" />
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          {c.last ? (
            <>
              <p className="text-[14.5px] text-[#6c6b83]">{t('exams.lastScore')}</p>
              <p className="text-[clamp(18px,2.3vh,22px)] font-[680] tracking-[-.4px] tabular-nums">
                {score} <span className="text-[.82em] font-[560] text-[#827e99]">/ {maxScore}</span>
              </p>
            </>
          ) : (
            <p className="text-[15.5px] text-[#6c6b83]">{c.state === 'active' ? t('exams.resumeNote') : c.state === 'next' ? t('exams.recommended') : t('exams.newVariant')}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {c.state === 'active' && c.activeAttemptId ? (
            <Link href={`/attempts/${c.activeAttemptId}`} className={btnPrimary()}>
              {t('exams.resume')}
              <ArrowRightIcon size={17} />
            </Link>
          ) : c.done && c.last ? (
            <>
              <Link href={`/attempts/${c.last.id}/result`} className={btnSoft()}>
                <ChartIcon size={18} />
                {t('exams.analysis')}
              </Link>
              <Link href={`/exams/${c.id}`} className={btnOutline('!px-3.5')} aria-label={`${t('exams.retake')}: ${c.title}`} title={t('exams.retake')}>
                <RotateIcon size={18} />
              </Link>
            </>
          ) : (
            <Link href={`/exams/${c.id}`} className={c.state === 'next' ? btnPrimary() : btnSoft()}>
              {t('exams.view')}
              <ArrowRightIcon size={17} />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
