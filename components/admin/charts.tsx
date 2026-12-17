import type { ReactNode } from 'react';
import { fmtDayShort, fmtInt } from '@/lib/admin/format';

// Yengil diagramma komponentlari (kutubxonasiz, server komponentlar). Har biri matnli ma'lumotga ham ega (title / jadval).

export interface Series {
  key: string;
  label: string;
  /** Tailwind fon sinfi (to'liq literal: bg-accent) */
  bg: string;
}

/** Kunlik ustunli diagramma (to'plangan). */
export function DailyChart({ rows, series, title }: { rows: ({ day: string } & Record<string, number | string>)[]; series: Series[]; title: string }) {
  const totals = rows.map((r) => series.reduce((s, x) => s + Number(r[x.key] ?? 0), 0));
  const max = Math.max(1, ...totals);
  const sum = totals.reduce((a, b) => a + b, 0);

  return (
    <figure className="flex flex-col gap-2" aria-label={title}>
      {sum === 0 ? (
        <p className="flex h-[160px] items-center justify-center rounded-lg bg-surface text-[14px] font-semibold text-muted">Bu oraliqda ma‘lumot yo‘q</p>
      ) : (
        <div className="flex h-[160px] items-end gap-px rounded-lg bg-surface px-1.5 pt-2" role="img" aria-label={`${title}: jami ${sum}`}>
          {rows.map((r, i) => (
            <div
              key={r.day}
              className="group relative flex h-full min-w-[2px] flex-1 flex-col justify-end"
              title={`${fmtDayShort(r.day)}: ${series.map((x) => `${x.label} ${r[x.key] ?? 0}`).join(', ')}`}
            >
              {series.map((x) => {
                const v = Number(r[x.key] ?? 0);
                return v > 0 ? <div key={x.key} className={`${x.bg} first:rounded-t-[2px]`} style={{ height: `${(v / max) * 100}%` }} /> : null;
              })}
              {totals[i] === 0 && <div className="h-px bg-line-strong" />}
            </div>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between text-[11px] font-bold text-muted">
        <span>{rows[0] ? fmtDayShort(rows[0].day) : ''}</span>
        <span>eng ko‘pi: {max}</span>
        <span>{rows.at(-1) ? fmtDayShort(rows.at(-1)!.day) : ''}</span>
      </div>
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] font-bold text-ink-soft">
        {series.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5">
            <span className={`size-2.5 rounded-sm ${s.bg}`} aria-hidden />
            {s.label}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

/** Gorizontal chiziqlar ro'yxati (daraja, bo'lim, element). */
export function HBars({ rows, empty = 'Ma‘lumot yo‘q' }: { rows: { label: ReactNode; value: number; max: number; text?: ReactNode; bg?: string }[]; empty?: string }) {
  if (rows.length === 0) return <p className="text-[14px] font-medium text-muted">{empty}</p>;
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((r, i) => (
        <li key={i} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-[13px] font-semibold text-ink sm:grid-cols-[minmax(0,14rem)_1fr_auto]">
          <span className="truncate" title={typeof r.label === 'string' ? r.label : undefined}>
            {r.label}
          </span>
          <div className="h-2.5 overflow-hidden rounded-full bg-track" role="presentation">
            <div className={`h-full rounded-full ${r.bg ?? 'bg-accent'}`} style={{ width: `${r.max > 0 ? Math.min(100, (r.value / r.max) * 100) : 0}%` }} />
          </div>
          <span className="min-w-12 text-right tabular-nums">{r.text ?? r.value}</span>
        </li>
      ))}
    </ul>
  );
}

/** Voronka: har bosqich boshidagi bosqichga nisbatan va oldingi bosqichga nisbatan foiz. */
export function Funnel({ steps }: { steps: { label: string; value: number; hint?: string }[] }) {
  const first = steps[0]?.value ?? 0;
  return (
    <ol className="flex flex-col gap-2">
      {steps.map((s, i) => {
        const prev = i === 0 ? null : steps[i - 1]!.value;
        const ofFirst = first > 0 ? Math.round((s.value / first) * 100) : null;
        const ofPrev = prev && prev > 0 ? Math.round((s.value / prev) * 100) : null;
        return (
          <li key={s.label} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-3 text-[13px] font-bold text-ink">
              <span>
                {i + 1}. {s.label}
              </span>
              <span className="tabular-nums">
                {s.value}
                <span className="ml-2 font-semibold text-muted">
                  {ofFirst === null ? '—' : `${ofFirst}%`}
                  {ofPrev !== null && i > 0 && ` · oldingidan ${ofPrev}%`}
                </span>
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-track">
              <div className="h-full rounded-full bg-brand" style={{ width: `${ofFirst ?? 0}%` }} />
            </div>
            {s.hint && <p className="text-[12px] font-medium text-muted">{s.hint}</p>}
          </li>
        );
      })}
    </ol>
  );
}

/** Ball gistogrammasi: 0–75, 5 balllik oraliqlar. */
export function ScoreHistogram({ buckets }: { buckets: { from: number; n: number }[] }) {
  const byFrom = new Map(buckets.map((b) => [b.from, b.n]));
  const cols = Array.from({ length: 15 }, (_, i) => ({ from: i * 5, n: byFrom.get(i * 5) ?? 0 }));
  const max = Math.max(1, ...cols.map((c) => c.n));
  const total = cols.reduce((s, c) => s + c.n, 0);
  if (total === 0) return <p className="text-[14px] font-medium text-muted">Hali topshirilgan natija yo‘q</p>;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex h-[140px] items-end gap-1" role="img" aria-label={`Ball taqsimoti, jami ${total} ta natija`}>
        {cols.map((c) => (
          <div key={c.from} className="flex h-full flex-1 flex-col justify-end" title={`${c.from}–${c.from + 5} ball: ${c.n}`}>
            <span className="text-center text-[11px] font-bold text-muted tabular-nums">{c.n || ''}</span>
            <div className={c.from >= 46 ? 'rounded-t bg-success' : 'rounded-t bg-accent'} style={{ height: `${(c.n / max) * 100}%`, minHeight: c.n ? 3 : 1 }} />
          </div>
        ))}
      </div>
      <div className="flex gap-1 text-center text-[10px] font-bold text-muted">
        {cols.map((c) => (
          <span key={c.from} className="flex-1">
            {c.from}
          </span>
        ))}
      </div>
      <p className="text-[12px] font-medium text-muted">Yashil: 46 va undan yuqori (daraja beriladigan ball). Oraliq: 5 ball.</p>
    </div>
  );
}

// --- Chiziqli va doiraviy diagrammalar (SVG, kutubxonasiz) ---

/** Silliq chiziq yo'li (Catmull-Rom → Bezier). */
function smoothPath(pts: [number, number][]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M${pts[0]![0]},${pts[0]![1]}`;
  let d = `M${pts[0]![0]},${pts[0]![1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[i + 2] ?? p2;
    const c1: [number, number] = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: [number, number] = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`;
  }
  return d;
}

/** Karta ichidagi kichik chiziqcha (tendensiya). Faqat ko'rinish: ma'noli son kartaning o'zida. */
export function Sparkline({ values, color = '#6c47ff', label }: { values: number[]; color?: string; label: string }) {
  if (values.length < 2 || values.every((v) => v === 0)) return null;
  const W = 96;
  const H = 36;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = Math.max(1, max - min);
  const pts = values.map((v, i): [number, number] => [(i / (values.length - 1)) * W, H - 3 - ((v - min) / span) * (H - 8)]);
  const line = smoothPath(pts);
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="shrink-0">
      <path d={`${line} L${W},${H} L0,${H} Z`} fill={color} opacity={0.1} />
      <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
}

/** Ikki seriyali silliq maydon diagrammasi (kunlar bo'yicha). Matnli jadval ham beriladi (ekran o'qish dasturi uchun). */
export function AreaChart({
  rows,
  series,
  title,
}: {
  rows: ({ day: string } & Record<string, number | string>)[];
  series: { key: string; label: string; color: string }[];
  title: string;
}) {
  const W = 640;
  const H = 220;
  const L = 34;
  const B = 24;
  const T = 8;
  const max = Math.max(1, ...rows.flatMap((r) => series.map((s) => Number(r[s.key] ?? 0))));
  const step = max <= 5 ? 1 : max <= 20 ? 5 : max <= 50 ? 10 : max <= 200 ? 50 : max <= 1000 ? 200 : 1000;
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);
  const x = (i: number) => L + (rows.length <= 1 ? (W - L) / 2 : (i / (rows.length - 1)) * (W - L - 8));
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  const labelEvery = Math.max(1, Math.ceil(rows.length / 7));
  const total = rows.reduce((s, r) => s + series.reduce((a, x2) => a + Number(r[x2.key] ?? 0), 0), 0);

  return (
    <figure className="flex flex-col gap-3" aria-label={title}>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] font-semibold text-ink-soft">
        {series.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: s.color }} aria-hidden />
            {s.label}
          </span>
        ))}
      </div>
      {total === 0 ? (
        <p className="flex h-[220px] items-center justify-center rounded-xl bg-surface text-[14px] font-semibold text-muted">Bu oraliqda ma‘lumot yo‘q</p>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${title}: jami ${total}`}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={L} x2={W} y1={y(t)} y2={y(t)} stroke="#e6e3f2" strokeDasharray={t === 0 ? undefined : '4 5'} />
              <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill="#6f6b8a">
                {t}
              </text>
            </g>
          ))}
          {series.map((s, si) => {
            const pts = rows.map((r, i): [number, number] => [x(i), y(Number(r[s.key] ?? 0))]);
            const line = smoothPath(pts);
            return (
              <g key={s.key}>
                {si === 0 && pts.length > 1 && <path d={`${line} L${pts.at(-1)![0]},${y(0)} L${pts[0]![0]},${y(0)} Z`} fill={s.color} opacity={0.1} />}
                <path d={line} fill="none" stroke={s.color} strokeWidth={2.5} strokeLinecap="round" />
                {rows.length <= 31 && pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={2.5} fill="#fff" stroke={s.color} strokeWidth={1.8} />)}
              </g>
            );
          })}
          {rows.map((r, i) =>
            i % labelEvery === 0 || i === rows.length - 1 ? (
              <text key={r.day} x={x(i)} y={H - 6} textAnchor="middle" fontSize={11} fill="#6f6b8a">
                {fmtDayShort(r.day)}
              </text>
            ) : null,
          )}
        </svg>
      )}
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">Kun</th>
            {series.map((s) => (
              <th key={s.key} scope="col">
                {s.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.day}>
              <th scope="row">{fmtDayShort(r.day)}</th>
              {series.map((s) => (
                <td key={s.key}>{String(r[s.key] ?? 0)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/** Halqa diagramma: markazda jami, o'ngda qiymatli ro'yxat (rang bilan birga matn va son beriladi). */
export function Donut({ slices, centerLabel, empty = 'Hali natija yo‘q' }: { slices: { label: string; value: number; color: string }[]; centerLabel: string; empty?: string }) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  if (total === 0) return <p className="text-[14px] font-medium text-muted">{empty}</p>;
  const R = 52;
  const C = 2 * Math.PI * R;
  const arcs = slices
    .filter((x) => x.value > 0)
    .reduce<{ label: string; color: string; len: number; offset: number }[]>((list, x) => {
      const offset = list.reduce((t, y) => t + y.len, 0);
      return [...list, { label: x.label, color: x.color, len: (x.value / total) * C, offset }];
    }, []);
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
      <svg viewBox="0 0 140 140" width={156} height={156} role="img" aria-label={`${centerLabel}: jami ${total}`} className="shrink-0 -rotate-90">
        <circle cx={70} cy={70} r={R} fill="none" stroke="#eceaf5" strokeWidth={18} />
        {arcs.map((s) => (
          <circle key={s.label} cx={70} cy={70} r={R} fill="none" stroke={s.color} strokeWidth={18} strokeDasharray={`${Math.max(0, s.len - 1.5)} ${C - Math.max(0, s.len - 1.5)}`} strokeDashoffset={-s.offset} />
        ))}
        <g className="rotate-90" style={{ transformOrigin: '70px 70px' }}>
          <text x={70} y={72} textAnchor="middle" fontSize={24} fontWeight={700} fill="#1e1b39">
            {fmtInt(total)}
          </text>
          <text x={70} y={90} textAnchor="middle" fontSize={11} fill="#6f6b8a">
            {centerLabel}
          </text>
        </g>
      </svg>
      <ul className="flex min-w-[140px] flex-1 flex-col gap-1.5 text-[14px] font-semibold text-ink">
        {slices.map((s) => (
          <li key={s.label} className="flex items-center gap-2">
            <span className="size-2.5 rounded-full" style={{ background: s.color }} aria-hidden />
            <span className="flex-1">{s.label}</span>
            <span className="tabular-nums">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
