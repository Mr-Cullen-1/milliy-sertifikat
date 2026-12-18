'use client';

import { useState } from 'react';
import { Art } from '@/components/art';
import { useLang, useT } from '@/components/i18n/provider';
import { ChevronDownIcon, InfoIcon } from '@/components/panel/icons';
import { card, cardSoft, focusRing } from '@/components/panel/ui';
import { DTM_FULL_SCORE, DTM_MAX, type DtmSubject } from '@/config/dtm';
import { dtmPoints, levelMinScore, LEVELS } from '@/lib/dtm';
import { formatPoints, formatScore } from '@/lib/format';

const SUBJECTS: DtmSubject[] = ['first', 'second', 'mandatory'];
const inputCls = `h-14 w-full rounded-2xl border border-[#e1e0ec] bg-white px-4 text-[18px] font-[500] text-[#1e1b39] ${focusRing}`;
const cardTitle = 'text-[clamp(20px,2.6vh,25px)] leading-tight font-[680] tracking-[-.8px] text-[#1e1b39]';

/** DTM kalkulyatori: ball yoki daraja bo'yicha, fan o'rni va natija bir joyda. Hisob lib/dtm.ts va config/dtm.ts dan. */
export function DtmCalculator({ initialScore, initialLevel }: { initialScore?: number; initialLevel?: string }) {
  const t = useT();
  const lang = useLang();
  const startWithScore = initialScore !== undefined;
  const [mode, setMode] = useState<'level' | 'score'>(startWithScore ? 'score' : 'level');
  const [level, setLevel] = useState(initialLevel && levelMinScore(initialLevel) !== undefined ? initialLevel : '');
  const [scoreText, setScoreText] = useState(initialScore !== undefined ? String(Math.round(initialScore * 10) / 10).replace('.', ',') : '');
  const [subject, setSubject] = useState<DtmSubject>('first');

  const parsedScore = scoreText.trim() === '' ? NaN : Number(scoreText.replace(',', '.'));
  const scoreValid = Number.isFinite(parsedScore) && parsedScore >= 0 && parsedScore <= 75;
  const score = mode === 'level' ? (level ? levelMinScore(level) : undefined) : scoreValid ? parsedScore : undefined;
  const result = score === undefined ? null : dtmPoints(subject, score);
  const subjectLabel: Record<DtmSubject, string> = { first: t('dtm.colFirst'), second: t('dtm.colSecond'), mandatory: t('dtm.subjectMandatory') };
  const proportional = result !== null && result.level !== null && subject !== 'mandatory' && score !== undefined && score < DTM_FULL_SCORE;

  return (
    <div className="flex flex-col gap-[clamp(10px,2.2vh,24px)]">
      {initialScore !== undefined && initialLevel && (
        <p className="rounded-2xl bg-[#f0ebff] px-5 py-3.5 text-[16px] font-[600] text-[#5332bc]">{t('dtm.fromMock', { score: formatScore(initialScore, lang), level: initialLevel })}</p>
      )}

      <div className="grid gap-[clamp(10px,2.2vh,24px)] xl:grid-cols-[minmax(0,1.17fr)_minmax(0,1fr)] xl:items-start xl:gap-6">
        <section className={`${card} flex flex-col gap-[clamp(14px,2.6vh,28px)] p-[clamp(18px,2.8vh,34px)] xl:order-none`} aria-label={t('dtm.methodTitle')}>
          <h2 className={cardTitle}>{t('dtm.methodTitle')}</h2>
          <div role="group" aria-label={t('dtm.mode')} className="grid grid-cols-2 gap-1 rounded-2xl bg-[#f1f0f7] p-1">
            {(['score', 'level'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
                className={`min-h-12 rounded-xl px-3 text-[16px] font-[620] transition ${focusRing} ${mode === m ? 'bg-white text-[#5332bc] shadow-[0_1px_5px_-1px_#28224f30]' : 'text-[#52496d] hover:text-[#1e1b39]'}`}
              >
                {m === 'level' ? t('dtm.byLevel') : t('dtm.byScore')}
              </button>
            ))}
          </div>

          {mode === 'level' ? (
            <div className="flex flex-col gap-2.5">
              <label htmlFor="dtm-level" className="text-[16.5px] font-[640] text-[#1e1b39]">
                {t('dtm.level')}
              </label>
              <span className="relative block">
                <select id="dtm-level" value={level} onChange={(e) => setLevel(e.target.value)} className={`${inputCls} appearance-none pr-12`}>
                  <option value="">{t('dtm.levelPlaceholder')}</option>
                  {LEVELS.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.code} ({l.min}+)
                    </option>
                  ))}
                </select>
                <ChevronDownIcon size={18} className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[#6c6b83]" />
              </span>
              <p className="text-[14.5px] font-[480] text-[#64617c]">{t('dtm.levelBasis')}</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              <label htmlFor="dtm-score" className="text-[16.5px] font-[640] text-[#1e1b39]">
                {t('dtm.scoreLabel')}
              </label>
              <span className="relative block">
                <input
                  id="dtm-score"
                  inputMode="decimal"
                  value={scoreText}
                  onChange={(e) => setScoreText(e.target.value.replace(/[^0-9.,]/g, '').slice(0, 5))}
                  placeholder="62,4"
                  aria-invalid={scoreText !== '' && !scoreValid}
                  className={`${inputCls} pr-20`}
                />
                {result?.level && <span className="absolute top-1/2 right-3 -translate-y-1/2 rounded-[10px] bg-[#f0ebff] px-3 py-1.5 text-[14.5px] font-[650] text-[#5a36cb]">{result.level}</span>}
              </span>
              {scoreText !== '' && !scoreValid && (
                <p role="alert" className="text-[14.5px] font-[600] text-[#b8402b]">
                  {t('dtm.scoreInvalid')}
                </p>
              )}
            </div>
          )}

          <hr className="border-[#eeeef5]" />

          <fieldset className="flex flex-col gap-3.5">
            <legend className="mb-3.5 text-[clamp(18px,2.4vh,22px)] font-[680] tracking-[-.5px] text-[#1e1b39]">{t('dtm.subjectQ')}</legend>
            <div role="radiogroup" aria-label={t('dtm.subjectQ')} className="flex flex-col gap-3">
              {SUBJECTS.map((s) => {
                const on = subject === s;
                return (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setSubject(s)}
                    className={`flex min-h-[72px] items-center gap-4 rounded-2xl border px-5 py-3 text-left transition ${focusRing} ${on ? 'border-[#6041ce] bg-[#f3efff]' : 'border-[#e1e0ec] bg-white hover:bg-[#faf9fe]'}`}
                  >
                    <span aria-hidden className={`flex size-[22px] shrink-0 items-center justify-center rounded-full border-2 ${on ? 'border-[#6041ce]' : 'border-[#cfcde0]'}`}>
                      {on && <span className="size-[10px] rounded-full bg-[#6041ce]" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[17.5px] font-[650] text-[#1e1b39]">{subjectLabel[s]}</span>
                      <span className="block text-[15px] font-[480] text-[#64617c]">{s === 'mandatory' ? t('dtm.hintGeneral') : t('dtm.hintSpecial')}</span>
                    </span>
                    <span className={`shrink-0 rounded-[10px] px-3 py-1.5 text-[14.5px] font-[640] ${on ? 'bg-[#e8e2ff] text-[#5332bc]' : 'bg-[#f1f0f7] text-[#6c6b83]'}`}>{t('dtm.upTo', { n: DTM_MAX[s] })}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        </section>

        <div className="flex min-w-0 flex-col gap-[clamp(10px,2.2vh,24px)]">
          <section aria-live="polite" aria-label={t('dtm.result')} className={`${cardSoft} relative overflow-hidden p-[clamp(18px,2.8vh,34px)]`}>
            <p className="text-[16px] font-[480] text-[#64617c]">{t('dtm.estimate')}</p>
            {result === null ? (
              <p className="mt-3 text-[18px] font-[560] text-[#52496d]">{t('dtm.emptyResult')}</p>
            ) : result.level === null ? (
              <p className="mt-3 text-[18px] font-[620] text-[#5332bc]">{t('dtm.none')}</p>
            ) : (
              <>
                <p className="mt-2 flex items-end gap-3 leading-none">
                  <span className="text-[clamp(44px,7vh,68px)] font-[700] tracking-[-2.5px] text-[#1e1b39]">{formatPoints(result.points, lang)}</span>
                  <span className="pb-2 text-[clamp(20px,3vh,30px)] font-[500] text-[#6c6b83]">/ {result.max}</span>
                </p>
                <p className="mt-4 flex flex-wrap items-center gap-3">
                  <span className="rounded-[10px] bg-white px-3 py-1.5 text-[15px] font-[650] text-[#5a36cb]">{result.level}</span>
                  <span className="text-[clamp(16px,2.2vh,19px)] font-[640] text-[#1e1b39]">{t('dtm.maxPct', { pct: formatScore(result.percent, lang) })}</span>
                </p>
                <div className="mt-4 h-2.5 max-w-[70%] overflow-hidden rounded-full bg-white/70" role="img" aria-label={`${Math.round(result.percent)}%`}>
                  <div className="h-full rounded-full bg-[#7552dd]" style={{ width: `${result.percent}%` }} />
                </div>
                {proportional && score !== undefined && (
                  <p className="mt-4 text-[15.5px] font-[480] text-[#64617c]">
                    {formatScore(score, lang)} ÷ {DTM_FULL_SCORE} × {result.max} ≈ {formatPoints(result.points, lang)}
                  </p>
                )}
              </>
            )}
            <Art name="chart" width={120} className="pointer-events-none absolute top-5 right-6 hidden h-auto w-[clamp(70px,10vh,120px)] sm:block" />
          </section>

          <section className={`${card} overflow-hidden`} aria-label={t('dtm.byLevelTitle')}>
            <div className="flex items-center justify-between gap-3 px-[clamp(18px,2.8vh,34px)] py-[clamp(14px,2.2vh,24px)]">
              <h2 className={cardTitle}>{t('dtm.byLevelTitle')}</h2>
              <span className="inline-flex items-center gap-2 text-[14.5px] font-[480] text-[#64617c]">
                <InfoIcon size={16} />
                {t('dtm.lowerBound')}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] border-collapse text-left">
                <thead className="border-y border-[#eeeef5] bg-[#faf9fd] text-[14.5px] font-[560] text-[#6c6b83]">
                  <tr>
                    <th scope="col" className="px-[clamp(18px,2.8vh,34px)] py-3 font-[560]">{t('dtm.colLevel')}</th>
                    <th scope="col" className="px-3 py-3 font-[560]">{t('dtm.colScore')}</th>
                    <th scope="col" className="px-3 py-3 font-[560]">{t('dtm.colFirst')}</th>
                    <th scope="col" className="px-3 py-3 font-[560]">{t('dtm.colSecond')}</th>
                    <th scope="col" className="px-[clamp(18px,2.8vh,34px)] py-3 text-right font-[560]">{t('dtm.colMandatory')}</th>
                  </tr>
                </thead>
                <tbody className="text-[16.5px] font-[480] text-[#1e1b39]">
                  {LEVELS.map((l) => {
                    const on = result?.level === l.code;
                    return (
                      <tr key={l.code} className={`border-b border-[#eeeef5] last:border-b-0 ${on ? 'bg-[#faf7ff]' : ''}`} aria-current={on ? 'true' : undefined}>
                        <th scope="row" className="px-[clamp(18px,2.8vh,34px)] py-[clamp(7px,1.5vh,16px)] text-left">
                          <span className={`inline-block rounded-[9px] px-3 py-1 text-[14.5px] font-[650] ${on ? 'bg-[#e8e2ff] text-[#5332bc]' : 'bg-[#f1f0f7] text-[#52496d]'}`}>{l.code}</span>
                          {on && <span className="sr-only"> ✓</span>}
                        </th>
                        <td className="px-3 tabular-nums">{l.min}</td>
                        {SUBJECTS.map((s) => (
                          <td key={s} className={`px-3 tabular-nums ${s === 'mandatory' ? 'px-[clamp(18px,2.8vh,34px)] text-right' : ''}`}>
                            {formatPoints(dtmPoints(s, l.min).points, lang)}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>

      <section className="flex items-start gap-3.5 rounded-3xl bg-[#f1f0f7] px-[clamp(16px,2.4vw,30px)] py-[clamp(14px,2.2vh,22px)] text-[14.5px] leading-[1.6] font-[480] text-[#64617c]" aria-label={t('dtm.rulesTitle')}>
        <InfoIcon size={20} className="mt-0.5 shrink-0" />
        <div className="space-y-1.5">
          <p>
            <strong className="font-[650] text-[#52496d]">{t('dtm.orderTitle')}</strong> {t('dtm.ruleTop')} {t('dtm.ruleProportional')} {t('dtm.ruleMandatory')}
          </p>
          <p>{t('dtm.caveat')}</p>
          <p className="text-[13.5px]">{t('dtm.source')}</p>
        </div>
      </section>
    </div>
  );
}
