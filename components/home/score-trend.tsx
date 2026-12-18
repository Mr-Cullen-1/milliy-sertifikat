import { CHART, chartGeometry, type ResultLite } from '@/lib/home/derive';
import { shortDate } from '@/lib/home/dates';
import { formatScore } from '@/lib/format';
import type { Lang } from '@/lib/i18n/config';

const GRID_Y = [32, 80, 133] as const;
const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(3)}%`;

/**
 * Oxirgi beshtagacha imtihonning taxminiy ballari (eski -> yangi). Maketda 384 x 173 nisbatda chiziladi.
 * Chiziq va to'r SVG da (nisbati o'zgarsa cho'ziladi, chiziq qalinligi o'zgarmaydi), nuqta va yozuvlar HTML da foizli joylashadi:
 * shuning uchun past ekranda grafik balandligi qisqarsa ham yozuvlar o'z o'lchamida o'qiladi.
 * Bitta natijada faqat nuqta (soxta o'sish chizilmaydi). Qiymat va sana matn bilan yoziladi, shuning uchun rangsiz ham o'qiladi.
 */
export function ScoreTrend({ points, max, lang, ariaLabel }: { points: ResultLite[]; max: number; lang: Lang; ariaLabel: string }) {
  const g = chartGeometry(
    points.map((p) => p.score),
    max,
  );
  const lastIndex = points.length - 1;
  return (
    <div role="img" aria-label={ariaLabel} className="relative block aspect-[384/173] w-full xl:absolute xl:inset-0 xl:aspect-auto">
      <svg viewBox={`0 0 ${CHART.W} ${CHART.H}`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 block h-full w-full overflow-visible">
        <defs>
          <linearGradient id="hm-area" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="#8764ed" stopOpacity=".27" />
            <stop offset="1" stopColor="#8764ed" stopOpacity=".02" />
          </linearGradient>
        </defs>
        {GRID_Y.map((y) => (
          <path key={y} d={`M0 ${y}H${CHART.W}`} stroke="#e2dfef" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />
        ))}
        {g.area && <path d={g.area} fill="url(#hm-area)" />}
        {points.length > 1 && <path d={g.line} fill="none" stroke="#7450dd" strokeWidth="3.4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
      </svg>
      {g.points.map((pt, i) => {
        const last = i === lastIndex;
        const left = pct(pt.x, CHART.W);
        return (
          <span key={points[i].id} aria-hidden>
            <span
              className={`absolute block -translate-x-1/2 -translate-y-1/2 rounded-full ${last ? 'size-[14.6px] bg-[#7450dd] shadow-[0_0_0_7.4px_#e2d9ff]' : 'box-border size-[12px] border-[2.6px] border-[#7450dd] bg-white'}`}
              style={{ left, top: pct(pt.y, CHART.H) }}
            />
            <span
              className={`absolute block -translate-x-1/2 -translate-y-full text-[14px] leading-none font-[650] whitespace-nowrap max-sm:text-[16px] ${last ? 'text-[#5d35cb]' : 'text-[#4d4a68]'}`}
              style={{ left, top: pct(pt.y, CHART.H), marginTop: -14 }}
            >
              {formatScore(pt.score, lang)}
            </span>
            <span className="absolute bottom-0 block -translate-x-1/2 text-[13px] leading-none whitespace-nowrap text-[#75738d] max-sm:text-[15px]" style={{ left }}>
              {shortDate(points[i].submittedAt, lang)}
            </span>
          </span>
        );
      })}
    </div>
  );
}
