'use client';

import { useEffect, useRef, useState } from 'react';
import { useT } from '@/components/i18n/provider';
import { Markdown } from '@/components/math/markdown';
import { ProOpenButton, useProModal } from '@/components/pro/pro-modal';
import { ReportButton } from '@/components/report/report-button';
import { SaveButton } from '@/components/saved/save-button';
import { useSaved } from '@/components/saved/use-saved';
import { Button } from '@/components/ui/button';
import type { Figure } from '@/lib/exam/payload';
import { FigureImage } from './figure';

export type ReviewStatus = 'ok' | 'wrong' | 'empty';

export interface ReviewItem {
  position: number;
  status: ReviewStatus;
  block: string;
  scoreText: string;
  stemMd: string;
  figure: Figure | null;
  given: string;
  partsText: string | null;
  correct: string | null;
  solutionMd: string | null;
  mistakeNoteMd: string | null;
  /** Pro obuna talab qiladigan savol: tafsilot serverda olib tashlanadi, bosganda Pro oynasi ochiladi. */
  locked?: boolean;
  /** Berilsa, oynada "saqlash" (yer belgisi) tugmasi chiqadi. */
  questionId?: string;
}

function LockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="5" y="11" width="14" height="9" rx="2.5" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

const chipTone: Record<ReviewStatus, string> = { ok: 'bg-[#e8f8f1] text-[#137b5d]', wrong: 'bg-[#fdeceb] text-[#b8402b]', empty: 'bg-[#f1f0f7] text-[#6c6b83]' };
const cell: Record<ReviewStatus, string> = {
  ok: 'bg-[#e8f8f1] text-[#137b5d] hover:bg-[#d9f2e8]',
  wrong: 'bg-[#fdeceb] text-[#b8402b] hover:bg-[#fadad7]',
  empty: 'bg-[#f1f0f7] text-[#6c6b83] hover:bg-[#e8e6f2]',
};
const mark: Record<ReviewStatus, string> = { ok: '✓', wrong: '✕', empty: '–' };

function TableView({ items, onOpen, statusLabel }: { items: ReviewItem[]; onOpen: (i: number) => void; statusLabel: (s: ReviewStatus) => string }) {
  const t = useT();
  const [only, setOnly] = useState<'all' | 'wrong'>('all');
  const wrongCount = items.filter((i) => i.status !== 'ok').length;
  const rows = items.map((it, i) => ({ it, i })).filter(({ it }) => only === 'all' || it.status !== 'ok');
  const tab = (on: boolean) => `min-h-10 rounded-[10px] px-4 text-[15px] font-[620] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6041ce] ${on ? 'bg-white text-[#5332bc] shadow-[0_1px_4px_-1px_#28224f30]' : 'text-[#6c6b83] hover:text-[#1e1b39]'}`;
  const pill: Record<ReviewStatus, string> = { ok: 'bg-[#e8f8f1] text-[#137b5d]', wrong: 'bg-[#fdeceb] text-[#b8402b]', empty: 'bg-[#f1f0f7] text-[#6c6b83]' };
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eeeef5] px-[clamp(16px,2vw,40px)] py-[clamp(10px,1.6vh,22px)]">
        <h2 className="text-[clamp(20px,2.6vh,25px)] leading-tight font-[680] tracking-[-.8px] text-[#1e1b39]">{t('result.review')}</h2>
        <div role="group" aria-label={t('result.review')} className="inline-flex gap-1 rounded-[13px] bg-[#f1f0f7] p-1">
          <button type="button" aria-pressed={only === 'all'} onClick={() => setOnly('all')} className={tab(only === 'all')}>
            {t('practice.tabAll', { n: items.length })}
          </button>
          <button type="button" aria-pressed={only === 'wrong'} onClick={() => setOnly('wrong')} className={tab(only === 'wrong')}>
            {t('practice.tabWrong', { n: wrongCount })}
          </button>
        </div>
      </div>
      <div className="grid grid-cols-[44px_minmax(0,1fr)_auto_18px] gap-x-3 border-b border-[#eeeef5] bg-[#faf9fd] px-[clamp(16px,2vw,40px)] py-3 text-[14px] font-[560] text-[#6c6b83] md:grid-cols-[64px_minmax(0,1fr)_minmax(0,1fr)_150px_24px] md:gap-x-5">
        <span>{t('practice.colNo')}</span>
        <span className="md:hidden">{t('practice.colYour')} → {t('practice.colCorrect')}</span>
        <span className="hidden md:block">{t('practice.colYour')}</span>
        <span className="hidden md:block">{t('practice.colCorrect')}</span>
        <span className="col-start-3 text-right md:col-start-auto md:text-left">{t('practice.colStatus')}</span>
        <span />
      </div>
      <ol className="min-h-0 flex-1 xl:overflow-y-auto">
        {rows.map(({ it, i }) => (
          <li key={it.position} className="border-b border-[#eeeef5] last:border-b-0">
            {it.locked ? null : (
              <button
                type="button"
                onClick={() => onOpen(i)}
                aria-label={t('practice.openQ', { n: it.position })}
                className="grid min-h-[clamp(44px,5.4vh,62px)] w-full grid-cols-[44px_minmax(0,1fr)_auto_18px] items-center gap-x-3 px-[clamp(16px,2vw,40px)] py-2 text-left hover:bg-[#faf9fe] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#6041ce] md:grid-cols-[64px_minmax(0,1fr)_minmax(0,1fr)_150px_24px] md:gap-x-5"
              >
                <span className="text-[16px] font-[560] text-[#1e1b39]">{it.position}</span>
                <span className="min-w-0 text-[15.5px] font-[560] break-words text-[#1e1b39] md:hidden">
                  {it.given}
                  {it.status !== 'ok' && it.correct && <span className="block text-[14px] font-[500] text-[#137b5d]">→ {it.correct}</span>}
                </span>
                <span className="hidden min-w-0 text-[16px] font-[560] break-words text-[#1e1b39] md:block">{it.given}</span>
                <span className="hidden min-w-0 text-[16px] font-[560] break-words text-[#1e1b39] md:block">{it.correct ?? ''}</span>
                <span className={`inline-flex w-fit items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-[14.5px] font-[620] ${pill[it.status]}`}>
                  <span aria-hidden>{mark[it.status]}</span>
                  {statusLabel(it.status)}
                </span>
                <span aria-hidden className="text-[#6c6b83]">›</span>
              </button>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

function CompactGrid({
  items,
  counts,
  onOpen,
  firstWrong,
  statusLabel,
}: {
  items: ReviewItem[];
  counts: Record<ReviewStatus, number>;
  onOpen: (i: number) => void;
  firstWrong: number;
  statusLabel: (s: ReviewStatus) => string;
}) {
  const t = useT();
  const pro = useProModal();
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-[clamp(10px,2vh,20px)]">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 className="text-[clamp(20px,2.6vh,25px)] leading-tight font-[680] tracking-[-.8px] text-[#1e1b39]">{t('result.review')}</h2>
        {firstWrong >= 0 && (
          <button
            type="button"
            onClick={() => onOpen(firstWrong)}
            className="inline-flex min-h-11 items-center gap-1 rounded-lg text-[14.5px] font-[620] text-[#5332bc] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6041ce]"
          >
            {t('result.seeMistakes')} <span aria-hidden>›</span>
          </button>
        )}
      </div>
      <ul className="flex flex-wrap gap-2.5" aria-label={t('result.review')}>
        {(['ok', 'wrong', 'empty'] as const).map((s) => (
          <li key={s} className={`inline-flex items-center gap-1.5 rounded-[11px] px-3 py-1.5 text-[14px] font-[620] ${chipTone[s]}`}>
            <span aria-hidden>{mark[s]}</span>
            {t(s === 'ok' ? 'result.nOk' : s === 'wrong' ? 'result.nWrong' : 'result.nEmpty', { n: counts[s] })}
          </li>
        ))}
      </ul>
      <ol className="grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-[clamp(8px,1.2vh,14px)] sm:grid-cols-[repeat(auto-fill,minmax(72px,1fr))] xl:grid-cols-9">
        {items.map((it, i) => (
          <li key={it.position}>
            {it.locked ? (
              <button
                type="button"
                onClick={() => pro.open()}
                aria-label={`${it.position}: ${t('pro.cardButton')}`}
                className="flex h-[clamp(44px,4.6vh,56px)] w-full items-center justify-center gap-1 rounded-2xl bg-[#f1f0f7] text-[16px] font-[650] text-[#6c6b83] hover:bg-[#e8e6f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6041ce]"
              >
                {it.position}
                <LockIcon />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpen(i)}
                aria-label={`${it.position}: ${statusLabel(it.status)}`}
                className={`flex h-[clamp(44px,4.6vh,56px)] w-full items-center justify-center gap-1.5 rounded-2xl text-[clamp(16px,2vh,19px)] font-[650] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6041ce] ${cell[it.status]}`}
              >
                {it.position}
                <span aria-hidden className="text-[.85em]">
                  {mark[it.status]}
                </span>
              </button>
            )}
          </li>
        ))}
      </ol>
      <p className="text-[14.5px] font-[480] text-[#64617c]">{t('result.pickHint')}</p>
    </div>
  );
}

const badge: Record<ReviewStatus, string> = { ok: 'bg-success', wrong: 'bg-danger', empty: 'bg-faint' };
const tile: Record<ReviewStatus, string> = {
  ok: 'border-success-line bg-success-soft/60 hover:bg-success-soft',
  wrong: 'border-[#f3c4c8] bg-[#fdecee] hover:bg-[#fbdde0]',
  empty: 'border-line bg-white hover:bg-surface',
};

/**
 * Savollar tahlili: bir xil o'lchamli kartalar to'ri; kartani bosganda yechim oynasi ochiladi (oldingi/keyingi savolga o'tish bilan).
 * Natija (to'g'ri/noto'g'ri/javobsiz) rangi va yorlig'i bilan ko'rinadi.
 * `locked` kartalar o'chirilgan ko'rinishda, lekin bosilganda Pro obuna oynasi ochiladi.
 */
export function ReviewGrid({
  items,
  listClassName = 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-4',
  autoOpen = false,
  savedIds = [],
  compact = false,
  table = false,
}: {
  /** Ixcham ko'rinish (natija sahifasi): sarlavha, holat chiplari, raqamli katakchalar va "Xatolarni ko'rish" havolasi. */
  compact?: boolean;
  /** Mashq natijasi: savollar jadvali (raqam, javob, to'g'ri javob, holat) va "Barchasi / Xatolar" almashtirgichi. */
  table?: boolean;
  items: ReviewItem[];
  listClassName?: string;
  /** Imtihon topshirilgan zahoti: 1-savol tahlili oynasi o'zi ochiladi. */
  autoOpen?: boolean;
  /** Foydalanuvchi allaqachon saqlagan savollar id lari. */
  savedIds?: string[];
}) {
  const t = useT();
  const pro = useProModal();
  const saved = useSaved(savedIds);
  const [open, setOpen] = useState<number | null>(() => (autoOpen && items[0] && !items[0].locked ? 0 : null));
  const ref = useRef<HTMLDialogElement>(null);

  // `?review=1` belgisini manzildan olib tashlaymiz: sahifani yangilaganda oyna qayta ochilmasin.
  useEffect(() => {
    if (autoOpen) window.history.replaceState(window.history.state, '', window.location.pathname);
  }, [autoOpen]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open !== null && !d.open) d.showModal();
    if (open === null && d.open) d.close();
  }, [open]);

  const statusLabel = (s: ReviewStatus) => (s === 'ok' ? t('result.ok') : s === 'wrong' ? t('result.wrong') : t('result.empty'));
  const item = open !== null ? items[open] : null;
  const count = (s: ReviewStatus) => items.filter((i) => i.status === s && !i.locked).length;
  const firstWrong = items.findIndex((i) => (i.status === 'wrong' || i.status === 'empty') && !i.locked);

  return (
    <>
      {compact && (
        <CompactGrid
          items={items}
          counts={{ ok: count('ok'), wrong: count('wrong'), empty: count('empty') }}
          onOpen={setOpen}
          firstWrong={firstWrong}
          statusLabel={statusLabel}
        />
      )}
      {table && <TableView items={items} onOpen={setOpen} statusLabel={statusLabel} />}
      <ol className={`grid gap-3 ${listClassName} ${compact || table ? 'hidden' : ''}`}>
        {items.map((it, i) => (
          <li key={it.position}>
            {it.locked ? (
              <ProOpenButton
                aria-label={`${it.position}: ${t('pro.cardButton')}`}
                aria-disabled="true"
                className="flex h-[124px] w-full cursor-pointer flex-col justify-between rounded-2xl border-2 border-b-[5px] border-line bg-surface px-3.5 py-3 text-left text-muted transition sm:h-[112px] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span className="flex items-center gap-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-line-strong text-[16px] font-black text-white">{it.position}</span>
                  <span className="flex min-w-0 flex-1 items-center gap-1.5 text-[16px] font-extrabold">
                    <LockIcon />
                    {t('pro.chip')}
                  </span>
                </span>
                <span className="text-[12px] leading-4 font-bold">{it.block}</span>
              </ProOpenButton>
            ) : (
              <button
                type="button"
                onClick={() => setOpen(i)}
                className={
                  'flex h-[124px] w-full flex-col justify-between sm:h-[112px] rounded-2xl border-2 border-b-[5px] px-3.5 py-3 text-left shadow-card transition ' +
                  'hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ' +
                  tile[it.status]
                }
              >
                <span className="flex items-center gap-2.5">
                  <span className={`flex size-8 shrink-0 items-center justify-center rounded-[10px] text-[16px] font-black text-white ${badge[it.status]}`}>
                    {it.position}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col leading-tight">
                    <span className="truncate text-[16px] font-extrabold text-ink">{statusLabel(it.status)}</span>
                    <span className="text-[13px] font-extrabold text-ink-soft">{it.scoreText}</span>
                  </span>
                </span>
                <span className="text-[12px] leading-4 font-bold text-muted">{it.block}</span>
              </button>
            )}
          </li>
        ))}
      </ol>

      <dialog
        ref={ref}
        onClose={() => setOpen(null)}
        onClick={(e) => {
          if (e.target === ref.current) setOpen(null);
        }}
        aria-labelledby="review-title"
        className="app-modal rounded-3xl border-2 border-b-[6px] border-line-strong bg-white p-0 text-ink shadow-xl"
      >
        {item && open !== null && (
          <div className="flex h-full flex-col">
            {/* Oyna nima ekani darrov tushunarli bo'lishi uchun sarlavha */}
            <div className="border-b-2 border-line bg-surface px-5 py-2.5">
              <h2 id="review-title" className="font-heading text-[18px] leading-6 font-semibold text-ink">
                {t('result.review')}
              </h2>
            </div>
            <div className="flex items-center gap-3 border-b-2 border-line px-5 py-4">
              <span className={`flex size-9 shrink-0 items-center justify-center rounded-[10px] text-[17px] font-black text-white ${badge[item.status]}`}>
                {item.position}
              </span>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="text-[18px] font-extrabold text-ink">{statusLabel(item.status)}</p>
                <p className="truncate text-[14px] font-bold text-muted">{item.block}</p>
              </div>
              <span className="text-[17px] font-extrabold text-ink-soft">{item.scoreText}</span>
              {item.questionId && <ReportButton key={item.questionId} questionId={item.questionId} context="attempt" />}
              {item.questionId && (
                <SaveButton
                  saved={saved.isSaved(item.questionId)}
                  pending={saved.pendingId === item.questionId}
                  error={saved.error}
                  onToggle={() => void saved.toggle(item.questionId!)}
                />
              )}
            </div>

            <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-5 py-5">
              <Markdown className="text-[19px] font-bold text-ink">{item.stemMd}</Markdown>
              {item.figure && <FigureImage figure={item.figure} />}
              <p className="text-[16px] font-bold text-muted">
                {t('result.yourAnswer')}: <span className="font-extrabold text-ink">{item.given}</span>
                {item.partsText && <span className="ml-3">{item.partsText}</span>}
              </p>
              {item.correct && (
                <p className="text-[16px] font-bold text-muted">
                  {t('result.correctAnswer')}: <span className="font-extrabold text-success-ink">{item.correct}</span>
                </p>
              )}
              {item.solutionMd && (
                <div className="rounded-2xl bg-brand-tint p-4">
                  <p className="mb-1.5 text-[15px] font-extrabold text-brand-ink">{t('result.solution')}</p>
                  <Markdown className="text-[17px] font-semibold text-ink">{item.solutionMd}</Markdown>
                </div>
              )}
              {item.mistakeNoteMd && (
                <div className="rounded-2xl bg-accent-soft p-4">
                  <p className="mb-1.5 text-[15px] font-extrabold text-accent">{t('result.mistake')}</p>
                  <Markdown className="text-[17px] font-semibold text-ink">{item.mistakeNoteMd}</Markdown>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t-2 border-line px-5 py-3.5">
              <Button variant="secondary" size="sm" onClick={() => setOpen(open - 1)} disabled={open === 0}>
                {t('common.back')}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setOpen(null)}>
                {t('common.close')}
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  if (items[open + 1]?.locked) {
                    setOpen(null);
                    pro.open();
                  } else setOpen(open + 1);
                }}
                disabled={!items[open + 1]}
              >
                {t('common.next')}
              </Button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
