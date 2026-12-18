'use client';

import { useActionState, useState, type ReactNode } from 'react';
import { startPracticeAction, type StartPracticeState } from '@/app/practice/actions';
import { useT } from '@/components/i18n/provider';
import { ArrowRightIcon, CheckCircleIcon, ChevronDownIcon } from '@/components/panel/icons';
import { btnPrimary, card, focusRing } from '@/components/panel/ui';
import {
  DEFAULT_PRACTICE_COUNT,
  PRACTICE_COUNTS,
  PRACTICE_DIFFICULTIES,
  PRACTICE_MODES,
  type PracticeDifficulty,
  type PracticeMode,
} from '@/lib/practice/config';

export interface SetupElement {
  /** Rasmiy mazmun elementi kodi: "2.4" */
  code: string;
  label: string;
  /** mavjud mashq savollari: barchasi va qiyinlik bo'yicha */
  counts: Record<PracticeDifficulty, number>;
}

/** Rasmiy bo'lim (7 ta) va uning mazmun elementlari. */
export interface SetupGroup {
  block: string;
  label: string;
  elements: SetupElement[];
}

const selectCls = `h-12 w-full appearance-none rounded-2xl border border-[#e1e0ec] bg-white pr-11 pl-4 text-[16px] font-[500] text-[#1e1b39] disabled:opacity-50 ${focusRing}`;
const optionCls = (on: boolean) =>
  `transition disabled:cursor-not-allowed disabled:opacity-45 ${focusRing} ${on ? 'border-[#6041ce] bg-[#f3efff] text-[#5332bc]' : 'border-[#e1e0ec] bg-white text-[#1e1b39] hover:bg-[#faf9fe]'}`;

function Step({ n, title, right }: { n: number; title: string; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-3 text-[clamp(17px,2.3vh,21px)] font-[650] tracking-[-.5px] text-[#1e1b39]">
        <span aria-hidden className="flex size-[34px] items-center justify-center rounded-[10px] bg-[#f0ebff] text-[15px] font-[700] text-[#5a36cb]">
          {n}
        </span>
        {title}
      </h2>
      {right}
    </div>
  );
}

/**
 * Mashqni sozlash: bo'lim -> mavzu (rasmiy mazmun elementi) -> qiyinlik -> rejim -> savollar soni.
 * `aside` (faol mashq, oxirgi mashqlar) o'ng ustunda; boshlash tugmasi shu forma ichida.
 */
export function PracticeSetup({ groups, aside }: { groups: SetupGroup[]; aside?: ReactNode }) {
  const t = useT();
  const all = groups.flatMap((g) => g.elements);
  const firstWithQuestions = all.find((e) => e.counts.all > 0)?.code ?? all[0]?.code ?? '';
  const [block, setBlock] = useState(firstWithQuestions);
  const [difficulty, setDifficulty] = useState<PracticeDifficulty>('all');
  const [mode, setMode] = useState<PracticeMode>('practice');
  const [count, setCount] = useState<number>(DEFAULT_PRACTICE_COUNT);
  const [state, action, pending] = useActionState<StartPracticeState, FormData>(startPracticeAction, {});

  const selected = all.find((e) => e.code === block);
  const group = groups.find((g) => g.elements.some((e) => e.code === block)) ?? groups[0];
  const available = selected?.counts[difficulty] ?? 0;
  const diffLabel: Record<PracticeDifficulty, string> = { all: t('practice.diffAll'), L1: t('practice.diffL1'), L2: t('practice.diffL2'), L3: t('practice.diffL3') };
  const modeLabel: Record<PracticeMode, [string, string]> = {
    practice: [t('practice.modePractice'), t('practice.modePracticeHint')],
    timed: [t('practice.modeTimed'), t('practice.modeTimedHint')],
    exam: [t('practice.modeExam'), t('practice.modeExamHint')],
  };
  const errText = state.error
    ? { none: t('practice.errNone'), tooMany: t('practice.errTooMany'), invalid: t('practice.errInvalid'), generic: t('practice.errGeneric') }[state.error]
    : null;

  const pickGroup = (blockId: string) => {
    const g = groups.find((x) => x.block === blockId);
    const next = g?.elements.find((e) => e.counts.all > 0) ?? g?.elements[0];
    if (next) {
      setBlock(next.code);
      // tanlangan qiyinlikda yangi mavzuda savol bo'lmasa, "Barchasi" ga qaytamiz
      if (next.counts[difficulty] === 0) setDifficulty('all');
    }
  };
  const pickTopic = (code: string) => {
    setBlock(code);
    const e = all.find((x) => x.code === code);
    if (e && e.counts[difficulty] === 0) setDifficulty('all');
  };

  const start = (cls: string) => (
    <button type="submit" disabled={pending || available === 0} className={btnPrimary(`min-h-12 w-full text-[16px] ${cls}`)}>
      {t('practice.startNew')}
      <ArrowRightIcon size={18} />
    </button>
  );

  return (
    <form action={action} className="grid gap-[clamp(10px,2.2vh,24px)] xl:min-h-0 xl:flex-1 xl:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)] xl:gap-6">
      <input type="hidden" name="block" value={block} />
      <input type="hidden" name="difficulty" value={difficulty} />
      <input type="hidden" name="mode" value={mode} />
      <input type="hidden" name="count" value={count} />

      <div className={`${card} order-2 flex min-w-0 flex-col gap-[clamp(14px,2.6vh,28px)] p-[clamp(18px,2.6vh,32px)] xl:order-none`}>
        <fieldset className="flex flex-col gap-[clamp(10px,1.8vh,18px)]">
          <legend className="sr-only">{t('practice.stepSection')}</legend>
          <Step n={1} title={t('practice.stepSection')} />
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-2 text-[15.5px] font-[620] text-[#1e1b39]">
              {t('practice.block')}
              <span className="relative block">
                <select value={group?.block ?? ''} onChange={(e) => pickGroup(e.target.value)} className={selectCls}>
                  {groups.map((g) => (
                    <option key={g.block} value={g.block} disabled={g.elements.every((e) => e.counts.all === 0)}>
                      {g.label}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon size={18} className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[#6c6b83]" />
              </span>
            </label>
            <label className="flex flex-col gap-2 text-[15.5px] font-[620] text-[#1e1b39]">
              {t('practice.topic')}
              <span className="relative block">
                <select value={block} onChange={(e) => pickTopic(e.target.value)} className={selectCls}>
                  {(group?.elements ?? []).map((e) => (
                    <option key={e.code} value={e.code} disabled={e.counts.all === 0}>
                      {e.code} · {e.label}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon size={18} className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[#6c6b83]" />
              </span>
            </label>
          </div>
        </fieldset>

        <hr className="border-[#eeeef5]" />

        <fieldset className="flex flex-col gap-[clamp(10px,1.8vh,18px)]">
          <legend className="sr-only">{t('practice.difficulty')}</legend>
          <Step n={2} title={t('practice.difficulty')} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PRACTICE_DIFFICULTIES.map((d) => {
              const n = selected?.counts[d] ?? 0;
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={difficulty === d}
                  disabled={n === 0}
                  onClick={() => setDifficulty(d)}
                  className={`flex min-h-12 items-center justify-center gap-2 rounded-2xl border px-3 text-[16px] font-[600] ${optionCls(difficulty === d)}`}
                >
                  {difficulty === d && <span aria-hidden>✓</span>}
                  {diffLabel[d]}
                </button>
              );
            })}
          </div>
        </fieldset>

        <hr className="border-[#eeeef5]" />

        <fieldset className="flex flex-col gap-[clamp(10px,1.8vh,18px)]">
          <legend className="sr-only">{t('practice.modeTitle')}</legend>
          <Step n={3} title={t('practice.modeTitle')} />
          <div role="radiogroup" aria-label={t('practice.modeTitle')} className="grid gap-3 md:grid-cols-3">
            {PRACTICE_MODES.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                onClick={() => setMode(m)}
                className={`flex min-h-[clamp(84px,11vh,112px)] items-start gap-3 rounded-2xl border p-4 text-left ${optionCls(mode === m)}`}
              >
                <span aria-hidden className={`mt-1 flex size-[22px] shrink-0 items-center justify-center rounded-full border-2 ${mode === m ? 'border-[#6041ce]' : 'border-[#cfcde0]'}`}>
                  {mode === m && <span className="size-[10px] rounded-full bg-[#6041ce]" />}
                </span>
                <span className="flex flex-col gap-1">
                  <span className="text-[17px] font-[650] text-[#1e1b39]">{modeLabel[m][0]}</span>
                  <span className="text-[14.5px] leading-[1.4] font-[480] text-[#64617c]">{modeLabel[m][1]}</span>
                </span>
              </button>
            ))}
          </div>
        </fieldset>

        <hr className="border-[#eeeef5]" />

        <fieldset className="flex flex-col gap-[clamp(10px,1.8vh,18px)]">
          <legend className="sr-only">{t('practice.count')}</legend>
          <Step
            n={4}
            title={t('practice.count')}
            right={
              <span className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-[14px] font-[620] ${available > 0 ? 'bg-[#e8f8f1] text-[#137b5d]' : 'bg-[#f1f0f7] text-[#6c6b83]'}`}>
                {available > 0 && <CheckCircleIcon size={16} />}
                {t('practice.available', { n: available })}
              </span>
            }
          />
          <div className="grid grid-cols-5 gap-3">
            {PRACTICE_COUNTS.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={count === c}
                onClick={() => setCount(c)}
                className={`flex min-h-12 items-center justify-center rounded-2xl border text-[16px] font-[600] ${optionCls(count === c)}`}
              >
                {c}
              </button>
            ))}
          </div>
          {available > 0 && available < count && <p className="text-[14.5px] font-[600] text-[#5332bc]">{t('practice.notEnough', { n: available })}</p>}
        </fieldset>

        {errText && (
          <p role="alert" className="rounded-2xl bg-[#fdeceb] px-4 py-3 text-[15.5px] font-[600] text-[#b8402b]">
            {errText}
          </p>
        )}
        <div className="xl:hidden">{start('')}</div>
      </div>

      <div className="order-1 flex min-w-0 flex-col gap-[clamp(10px,2.2vh,24px)] xl:order-none xl:min-h-0">
        {aside}
        <div className="hidden xl:block">{start('')}</div>
      </div>
    </form>
  );
}
