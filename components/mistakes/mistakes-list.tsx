'use client';

import { useEffect, useRef, useState } from 'react';
import { FigureImage } from '@/components/exam/figure';
import { useT } from '@/components/i18n/provider';
import { Markdown } from '@/components/math/markdown';
import { ArrowLeftIcon, ArrowRightIcon, BookmarkIcon, CalendarIcon, ChevronDownIcon, ChevronRightIcon, LayersIcon, LockIcon, SparklesIcon, XIcon } from '@/components/panel/icons';
import { ReportDialog } from '@/components/panel/report-dialog';
import { btnOutline, btnSoft, card, focusRing } from '@/components/panel/ui';
import { ProOpenButton, useProModal } from '@/components/pro/pro-modal';
import { useSaved } from '@/components/saved/use-saved';
import type { Figure } from '@/lib/exam/payload';

export interface MistakeDetail {
  stemMd: string;
  figure: Figure | null;
  lastText: string;
  /** Oxirgi javob to'g'ri bo'lgan (saqlangan savollarda): "Sizning javobingiz" yashil ko'rsatiladi */
  lastOk?: boolean;
  correct: string | null;
  solutionMd: string | null;
  mistakeNoteMd: string | null;
}

export interface MistakeRow {
  id: string;
  blockId: number;
  blockLabel: string;
  /** Mavzu nomi (qator sarlavhasi) */
  topicText: string;
  /** Chapdagi holat belgisi (matn bilan): "3 marta xato", "Javobsiz" */
  badge?: { text: string; tone: 'danger' | 'neutral' } | null;
  /** Saqlangan sana (faqat /saved) */
  dateText?: string;
  /** Pro obuna talab qiladi: tafsilot serverda olib tashlanadi (detail = null). */
  locked: boolean;
  detail: MistakeDetail | null;
}

const PAGE_SIZE = 6;
const tint = ['bg-[#fff0e6] text-[#c2570c]', 'bg-[#f0ebff] text-[#5a36cb]'];

/**
 * Xatolar / saqlangan savollar ro'yxati: bo'lim filtri (mobilda ochiladigan ro'yxat), 6 tadan sahifalash,
 * qatorni bosganda tahlil oynasi (oldingi/keyingi filtrlangan ro'yxat bo'yicha), saqlash belgisi qatorni ochmaydi.
 * Filtr va sahifa holati tahlil oynasi yopilganda o'zgarmaydi.
 */
export function MistakesList({ rows, savedIds = [], variant }: { rows: MistakeRow[]; savedIds?: string[]; variant: 'mistakes' | 'saved' }) {
  const t = useT();
  const pro = useProModal();
  const saved = useSaved(savedIds);
  const [block, setBlock] = useState<number | 'all'>('all');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const sections = [...new Map(rows.map((r) => [r.blockId, r.blockLabel])).entries()].sort(([a], [b]) => a - b);
  const filtered = block === 'all' ? rows : rows.filter((r) => r.blockId === block);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const cur = Math.min(page, pages - 1);
  const shown = filtered.slice(cur * PAGE_SIZE, (cur + 1) * PAGE_SIZE);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open !== null && !d.open) d.showModal();
    if (open === null && d.open) d.close();
  }, [open]);

  const pickBlock = (b: number | 'all') => {
    setBlock(b);
    setPage(0);
  };
  const current = open !== null ? filtered[open] : null;
  const detail = current?.detail ?? null;
  const nextRow = open !== null ? filtered[open + 1] : undefined;
  const where = `${variant === 'saved' ? t('nav.saved') : t('nav.mistakes')}${current ? ` · ${current.topicText}` : ''}`;
  const countOf = (b: number | 'all') => (b === 'all' ? rows.length : rows.filter((r) => r.blockId === b).length);

  return (
    <div className="grid gap-[clamp(10px,2.2vh,24px)] xl:grid-cols-[minmax(0,1fr)_minmax(0,2.9fr)] xl:items-start xl:gap-6">
      {/* Filtr: katta ekranda ro'yxat, mobilda ochiladigan tanlov */}
      <aside className={`${card} hidden p-[clamp(16px,2.4vh,28px)] xl:block`} aria-label={t('mistakes.sections')}>
        <h2 className="text-[clamp(20px,2.6vh,25px)] leading-tight font-[680] tracking-[-.8px] text-[#1e1b39]">{t('mistakes.sections')}</h2>
        <ul className="mt-4 flex flex-col gap-1.5">
          {(['all', ...sections.map(([id]) => id)] as const).map((b) => {
            const on = block === b;
            const label = b === 'all' ? t('mistakes.allSections') : (sections.find(([id]) => id === b)?.[1] ?? '');
            return (
              <li key={String(b)}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => pickBlock(b)}
                  className={`flex min-h-12 w-full items-center gap-3 rounded-[14px] px-4 text-left text-[16px] transition ${focusRing} ${on ? 'bg-[#f0ebff] font-[640] text-[#5332bc]' : 'font-[480] text-[#52496d] hover:bg-[#faf9fe]'}`}
                >
                  {b === 'all' && <LayersIcon size={19} />}
                  <span className="min-w-0 flex-1">{label}</span>
                  <span className="font-[620] tabular-nums">{countOf(b)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>
      <label className="relative block xl:hidden">
        <span className="sr-only">{t('mistakes.filterLabel')}</span>
        <select
          value={String(block)}
          onChange={(e) => pickBlock(e.target.value === 'all' ? 'all' : Number(e.target.value))}
          className={`h-12 w-full appearance-none rounded-2xl border border-[#e1e0ec] bg-white pr-11 pl-4 text-[16px] font-[560] text-[#1e1b39] ${focusRing}`}
        >
          <option value="all">{`${t('mistakes.allSections')} · ${rows.length}`}</option>
          {sections.map(([id, label]) => (
            <option key={id} value={id}>{`${label} · ${countOf(id)}`}</option>
          ))}
        </select>
        <ChevronDownIcon size={18} className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[#6c6b83]" />
      </label>

      <section className={`${card} min-w-0 overflow-hidden`} aria-label={t('mistakes.listAria')}>
        <h2 className="px-[clamp(16px,2.4vh,30px)] py-[clamp(14px,2.2vh,24px)] text-[clamp(20px,2.6vh,25px)] leading-tight font-[680] tracking-[-.8px] text-[#1e1b39]">
          {t('mistakes.nQuestions', { n: filtered.length })}
        </h2>
        <ol className="divide-y divide-[#eeeef5] border-t border-[#eeeef5]">
          {shown.map((r, i) => {
            const index = cur * PAGE_SIZE + i;
            const isSaved = saved.isSaved(r.id);
            const num = (
              <span aria-hidden className={`flex size-[clamp(40px,5.6vh,52px)] shrink-0 items-center justify-center rounded-[14px] text-[17px] font-[700] ${tint[variant === 'saved' ? 1 : r.badge?.tone === 'danger' ? 0 : 1]}`}>
                {index + 1}
              </span>
            );
            return (
              <li key={r.id} className="flex items-center gap-2 px-[clamp(12px,2vh,26px)] py-[clamp(8px,1.4vh,14px)]">
                {r.locked ? (
                  <ProOpenButton aria-label={`${r.topicText}: ${t('pro.cardButton')}`} aria-disabled="true" className={`flex min-h-14 min-w-0 flex-1 cursor-pointer items-center gap-4 rounded-2xl px-1 text-left ${focusRing}`}>
                    {num}
                    <span className="min-w-0 flex-1 text-[17px] font-[640] text-[#1e1b39]">{r.topicText}</span>
                    <span className="flex items-center gap-1.5 text-[14.5px] font-[620] text-[#6c6b83]">
                      <LockIcon size={17} />
                      {t('pro.chip')}
                    </span>
                  </ProOpenButton>
                ) : (
                  <button type="button" onClick={() => setOpen(index)} aria-label={`${r.topicText}: ${t('mistakes.view')}`} className={`flex min-h-14 min-w-0 flex-1 items-center gap-4 rounded-2xl px-1 text-left hover:bg-[#faf9fe] ${focusRing}`}>
                    {num}
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="text-[17px] font-[650] tracking-[-.3px] text-[#1e1b39]">{r.topicText}</span>
                        <span className="rounded-lg bg-[#f1f0f7] px-2.5 py-0.5 text-[13.5px] font-[560] text-[#6c6b83]">{r.blockLabel}</span>
                      </span>
                      {r.detail && <Markdown className="mt-1 text-[15px] font-[480] text-[#64617c]">{r.detail.stemMd}</Markdown>}
                    </span>
                    {r.badge && (
                      <span className={`hidden shrink-0 rounded-[10px] px-3 py-1.5 text-[14px] font-[620] sm:inline-block ${r.badge.tone === 'danger' ? 'bg-[#fdeceb] text-[#b8402b]' : 'bg-[#f1f0f7] text-[#6c6b83]'}`}>{r.badge.text}</span>
                    )}
                    {r.dateText && (
                      <span className="hidden shrink-0 items-center gap-2 text-[14.5px] font-[480] text-[#64617c] sm:inline-flex">
                        <CalendarIcon size={17} />
                        {r.dateText}
                      </span>
                    )}
                  </button>
                )}
                {!r.locked && (
                  <button
                    type="button"
                    onClick={() => void saved.toggle(r.id)}
                    disabled={saved.pendingId === r.id}
                    aria-pressed={isSaved}
                    aria-label={isSaved ? t('mistakes.unsaveRow') : t('mistakes.saveRow')}
                    title={isSaved ? t('mistakes.unsaveRow') : t('mistakes.saveRow')}
                    className={`flex size-11 shrink-0 items-center justify-center rounded-xl text-[#5a36cb] hover:bg-[#f0ebff] disabled:opacity-60 ${focusRing}`}
                  >
                    <BookmarkIcon size={21} fill={isSaved ? 'currentColor' : 'none'} />
                  </button>
                )}
                {!r.locked && <ChevronRightIcon size={18} className="shrink-0 text-[#6c6b83] max-sm:hidden" />}
              </li>
            );
          })}
        </ol>
        {saved.error && (
          <p role="alert" className="border-t border-[#eeeef5] px-6 py-3 text-[14px] font-[600] text-[#b8402b]">
            {t(`saved.err.${saved.error}`)}
          </p>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-[#eeeef5] px-[clamp(16px,2.4vh,30px)] py-3">
          <p className="text-[15px] font-[480] text-[#64617c]" aria-live="polite">
            {filtered.length === 0 ? '' : t('mistakes.range', { from: cur * PAGE_SIZE + 1, to: Math.min(filtered.length, (cur + 1) * PAGE_SIZE), n: filtered.length })}
          </p>
          {pages > 1 && (
            <div className="flex gap-2">
              <button type="button" onClick={() => setPage(cur - 1)} disabled={cur === 0} className={btnOutline('px-4')}>
                <ArrowLeftIcon size={16} />
                <span className="max-sm:sr-only">{t('mistakes.pagePrev')}</span>
              </button>
              <button type="button" onClick={() => setPage(cur + 1)} disabled={cur >= pages - 1} className={btnSoft('px-4')}>
                <span className="max-sm:sr-only">{t('mistakes.pageNext')}</span>
                <ArrowRightIcon size={16} />
              </button>
            </div>
          )}
        </div>
      </section>

      <dialog
        ref={dialogRef}
        onClose={() => setOpen(null)}
        onClick={(e) => {
          if (e.target === dialogRef.current) setOpen(null);
        }}
        aria-labelledby="mistake-title"
        className="m-auto flex max-h-[94dvh] w-[min(94vw,900px)] flex-col overflow-hidden rounded-[28px] border-0 bg-white p-0 text-[#1e1b39] shadow-[0_30px_80px_-20px_#1e1b3977] backdrop:bg-[#1e1b39]/45 backdrop:backdrop-blur-sm"
      >
        {current && detail && open !== null && (
          <>
            <div className="flex items-center justify-between gap-3 border-b border-[#eeeef5] px-[clamp(18px,3vw,36px)] py-[clamp(14px,2.4vh,24px)]">
              <h2 id="mistake-title" className="flex flex-wrap items-center gap-3 text-[clamp(21px,2.6vw,27px)] font-[700] tracking-[-.9px]">
                {t('mistakes.dialogTitle')}
                <span className="rounded-[10px] bg-[#f1f0f7] px-3 py-1 text-[14.5px] font-[620] tracking-normal text-[#6c6b83]">
                  {open + 1} / {filtered.length}
                </span>
              </h2>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void saved.toggle(current.id)}
                  disabled={saved.pendingId === current.id}
                  aria-pressed={saved.isSaved(current.id)}
                  className={btnSoft('px-4')}
                >
                  <BookmarkIcon size={18} fill={saved.isSaved(current.id) ? 'currentColor' : 'none'} />
                  {saved.isSaved(current.id) ? t('saved.saved').split(':')[0] : t('saved.save')}
                </button>
                <button type="button" onClick={() => setOpen(null)} aria-label={t('mistakes.closeLabel')} className={`flex size-11 items-center justify-center rounded-full bg-[#f1f0f7] text-[#52496d] hover:bg-[#e8e6f2] ${focusRing}`}>
                  <XIcon size={18} />
                </button>
              </div>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-[clamp(14px,2.4vh,22px)] overflow-y-auto px-[clamp(18px,3vw,36px)] py-[clamp(14px,2.4vh,26px)]">
              <div className="flex flex-wrap gap-2.5">
                <span className="rounded-[10px] bg-[#f0ebff] px-3 py-1.5 text-[14.5px] font-[620] text-[#5a36cb]">{current.blockLabel}</span>
                {current.badge && <span className={`rounded-[10px] px-3 py-1.5 text-[14.5px] font-[620] ${current.badge.tone === 'danger' ? 'bg-[#fdeceb] text-[#b8402b]' : 'bg-[#f1f0f7] text-[#6c6b83]'}`}>{current.badge.text}</span>}
              </div>
              <Markdown className="text-[clamp(17px,2.2vh,20px)] font-[620] text-[#1e1b39]">{detail.stemMd}</Markdown>
              {detail.figure && <FigureImage figure={detail.figure} />}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className={`min-w-0 rounded-[20px] p-5 ${detail.lastOk ? 'bg-[#e4f7ee]' : 'bg-[#fdeceb]'}`}>
                  <p className={`flex items-center gap-2 text-[16px] font-[640] ${detail.lastOk ? 'text-[#137b5d]' : 'text-[#b8402b]'}`}>
                    <span aria-hidden>{detail.lastOk ? '✓' : '✕'}</span>
                    {t('mistakes.yourAnswer')}
                  </p>
                  <p className={`mt-3 text-[clamp(20px,2.6vh,26px)] font-[600] break-words ${detail.lastOk ? 'text-[#137b5d]' : 'text-[#b8402b]'}`}>{detail.lastText}</p>
                </div>
                {detail.correct && (
                  <div className="min-w-0 rounded-[20px] bg-[#e4f7ee] p-5">
                    <p className="flex items-center gap-2 text-[16px] font-[640] text-[#137b5d]">
                      <span aria-hidden>✓</span>
                      {t('mistakes.correct')}
                    </p>
                    <p className="mt-3 text-[clamp(20px,2.6vh,26px)] font-[600] break-words text-[#137b5d]">{detail.correct}</p>
                  </div>
                )}
              </div>
              {detail.solutionMd && (
                <div>
                  <h3 className="text-[18px] font-[680]">{t('mistakes.solution')}</h3>
                  <Markdown className="mt-2 text-[16.5px] font-[480] text-[#52496d]">{detail.solutionMd}</Markdown>
                </div>
              )}
              {detail.mistakeNoteMd && (
                <div className="flex items-start gap-3 rounded-2xl bg-[#fff1e8] px-5 py-4 text-[#b3470d]">
                  <SparklesIcon size={20} className="mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[14.5px] font-[650]">{t('mistakes.mistake')}</p>
                    <Markdown className="mt-1 text-[16px] font-[480]">{detail.mistakeNoteMd}</Markdown>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eeeef5] px-[clamp(18px,3vw,36px)] py-[clamp(12px,2vh,20px)]">
              <ReportDialog key={current.id} questionId={current.id} context="mistakes" where={where} stemMd={detail.stemMd} />
              <div className="flex gap-3">
                <button type="button" onClick={() => setOpen(open - 1)} disabled={open === 0} className={btnOutline('px-5')}>
                  <ArrowLeftIcon size={16} />
                  {t('mistakes.prevQ')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (nextRow?.locked) {
                      setOpen(null);
                      pro.open();
                    } else setOpen(open + 1);
                  }}
                  disabled={!nextRow}
                  className={btnSoft('px-5')}
                >
                  {t('mistakes.nextQ')}
                  <ArrowRightIcon size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
