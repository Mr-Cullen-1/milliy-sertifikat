'use client';

import { useEffect, useRef, useState } from 'react';
import { formatScore } from '@/lib/format';
import type { Lang } from '@/lib/i18n/config';

export interface ScorePoint {
  id: string;
  label: string;
  score: number;
}

const PAD = { l: 40, r: 28, t: 34, b: 34 };

/** Silliq chiziq (Catmull-Rom -> Bezier). */
function smooth(pts: [number, number][]): string {
  if (pts.length === 1) return `M${pts[0][0]},${pts[0][1]}`;
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
  }
  return d;
}

/**
 * Taxminiy ballar chizig'i (eski -> yangi, 12 tagacha). Konteyner o'lchamiga moslanadi (matn buzilmaydi).
 * Jadval emas, shuning uchun ekran o'quvchisi uchun qisqa matnli ro'yxat berilgan (sr-only).
 */
export function ScoreLine({ points, lang, ariaLabel }: { points: ScorePoint[]; lang: Lang; ariaLabel: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 640, h: 240 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      if (width > 0 && height > 0) setSize({ w: Math.round(width), h: Math.round(height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scores = points.map((p) => p.score);
  const lo = Math.max(0, Math.floor((Math.min(...scores) - 4) / 10) * 10);
  let hi = Math.min(75, Math.ceil((Math.max(...scores) + 2) / 10) * 10);
  if (hi <= lo) hi = lo + 10;
  const ticks: number[] = [];
  for (let v = lo; v <= hi; v += 10) ticks.push(v);
  const { w, h } = size;
  const x = (i: number) => (points.length === 1 ? (PAD.l + w - PAD.r) / 2 : PAD.l + ((w - PAD.l - PAD.r) * i) / (points.length - 1));
  const y = (v: number) => PAD.t + (h - PAD.t - PAD.b) * (1 - (v - lo) / (hi - lo));
  const xy = points.map((p, i): [number, number] => [x(i), y(p.score)]);
  const line = smooth(xy);
  const base = h - PAD.b;
  const area = points.length > 1 ? `${line} L${xy[xy.length - 1][0]},${base} L${xy[0][0]},${base} Z` : '';
  // yorliqlar bir-biriga tegmasin: kenglikka qarab har n-chi sana
  const every = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor((w - PAD.l - PAD.r) / 64))));

  return (
    <div ref={ref} className="relative h-full min-h-[190px] w-full">
      <svg width={w} height={h} role="img" aria-label={ariaLabel} className="absolute inset-0 overflow-visible">
        <defs>
          <linearGradient id="score-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7552dd" stopOpacity=".2" />
            <stop offset="1" stopColor="#7552dd" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={w - PAD.r + 12} y1={y(v)} y2={y(v)} stroke="#e6e4f0" strokeDasharray="4 5" />
            <text x={PAD.l - 14} y={y(v) + 4} textAnchor="end" fontSize="13" fill="#6c6b83">
              {v}
            </text>
          </g>
        ))}
        {area && <path d={area} fill="url(#score-area)" />}
        <path d={line} fill="none" stroke="#7552dd" strokeWidth="3" strokeLinecap="round" />
        {points.map((p, i) => (
          <g key={p.id}>
            <circle cx={xy[i][0]} cy={xy[i][1]} r="5.5" fill="#fff" stroke="#7552dd" strokeWidth="3" />
            <text x={xy[i][0]} y={xy[i][1] - 14} textAnchor="middle" fontSize="14" fontWeight="650" fill="#5a36cb">
              {formatScore(p.score, lang)}
            </text>
            {(i % every === 0 || i === points.length - 1) && (
              <text x={xy[i][0]} y={h - 8} textAnchor="middle" fontSize="13" fill="#6c6b83">
                {p.label}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}
