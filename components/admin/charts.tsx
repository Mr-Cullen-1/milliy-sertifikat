import type { ReactNode } from 'react';
import { fmtDayShort } from '@/lib/admin/format';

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
