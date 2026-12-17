'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { ICONS } from './icons';
import { btn } from './ui';

export interface PreviewSlide {
  position: number;
  /** "Tenglamalar · Y-1 · L2" */
  caption: string;
  externalId: string | null;
  questionHref: string;
  keyText: string;
  translated: boolean;
  /** server tomonda chizilgan savol (matn + variantlar) */
  body: ReactNode;
}

/**
 * Variant ko'rigi (maket 23): bitta savol, kalit yashirin (tugma bilan ochiladi), o'ngda 1–45 tezkor o'tish.
 * Ko'rilgan va belgilangan savollar faqat shu oynada eslab turiladi (bazaga yozilmaydi).
 */
export function PreviewShell({ slides }: { slides: PreviewSlide[] }) {
  const [index, setIndex] = useState(0);
  const [viewed, setViewed] = useState<ReadonlySet<number>>(() => new Set([0]));
  const [flagged, setFlagged] = useState<ReadonlySet<number>>(() => new Set());
  const [showKey, setShowKey] = useState(false);
  const total = slides.length;
  const s = slides[index];

  const go = (i: number) => {
    const n = Math.min(total - 1, Math.max(0, i));
    setIndex(n);
    setViewed((v) => new Set(v).add(n));
  };
  const toggleFlag = () =>
    setFlagged((f) => {
      const n = new Set(f);
      if (n.has(index)) n.delete(index);
      else n.add(index);
      return n;
    });

  if (!s) return <p className="text-[14px] font-medium text-muted">Variantda savol yo&apos;q.</p>;

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex min-w-0 flex-col gap-4">
        <section className="flex flex-col rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(30,27,57,0.04)]">
          <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4 text-[14px]">
            <span className="rounded-lg bg-accent-soft px-2.5 py-1 font-extrabold text-accent tabular-nums">
              {s.position} / {total}
            </span>
            <span className="font-bold text-ink-soft">{s.caption}</span>
            {!s.translated && <span className="rounded-md bg-[#fff0dc] px-2 py-0.5 text-[12px] font-bold text-[#8a4b00]">tarjima yo&apos;q</span>}
            <Link href={s.questionHref} className="ml-auto inline-flex items-center gap-1 font-bold text-accent hover:underline">
              {s.externalId ?? 'Savol'} <ICONS.external width={14} height={14} />
            </Link>
          </div>
          <div className="min-h-[260px] p-6">{s.body}</div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3.5">
            {showKey ? (
              <p className="rounded-lg bg-success-soft px-3 py-1.5 text-[14.5px] font-extrabold text-success-ink">Kalit: {s.keyText}</p>
            ) : (
              <span className="inline-flex items-center gap-2 text-[14px] font-medium text-muted">
                <ICONS.lock width={16} height={16} /> Javob kaliti yashirilgan
              </span>
            )}
            <button type="button" onClick={() => setShowKey((v) => !v)} aria-pressed={showKey} className="inline-flex items-center gap-1.5 text-[14px] font-bold text-accent hover:underline">
              {showKey ? <ICONS.eyeoff width={16} height={16} /> : <ICONS.eye width={16} height={16} />}
              {showKey ? 'Kalitni yashirish' : "Kalitni ko'rsatish"}
            </button>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className={btn('secondary')}>
            <ICONS.chevleft width={16} height={16} /> Oldingi savol
          </button>
          <button type="button" onClick={toggleFlag} aria-pressed={flagged.has(index)} className={btn(flagged.has(index) ? 'accent' : 'secondary')}>
            <ICONS.flag width={16} height={16} /> {flagged.has(index) ? 'Belgilangan' : 'Belgilash'}
          </button>
          <button type="button" onClick={() => go(index + 1)} disabled={index === total - 1} className={btn('primary')}>
            Keyingi savol <ICONS.chevron width={16} height={16} />
          </button>
        </div>
      </div>

      <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(30,27,57,0.04)]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-heading text-[18px] font-semibold">Savollar</h2>
          <span className="text-[13.5px] font-bold text-muted tabular-nums">
            {viewed.size} / {total} ko&apos;rildi
          </span>
        </div>
        <ol className="grid grid-cols-6 gap-2">
          {slides.map((x, i) => {
            const current = i === index;
            const seen = viewed.has(i);
            return (
              <li key={x.position}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={current ? 'true' : undefined}
                  aria-label={`${x.position}-savol${flagged.has(i) ? ' (belgilangan)' : ''}${seen ? ", ko'rilgan" : ''}`}
                  className={`relative flex h-10 w-full items-center justify-center rounded-lg text-[14px] font-bold tabular-nums transition focus-visible:outline-2 focus-visible:outline-accent ${
                    current ? 'bg-accent text-white' : seen ? 'bg-success-soft text-success-ink hover:bg-success-line/60' : 'bg-track text-muted hover:bg-line'
                  }`}
                >
                  {x.position}
                  {flagged.has(i) && <span aria-hidden className="absolute top-1 right-1 size-1.5 rounded-full bg-brand" />}
                </button>
              </li>
            );
          })}
        </ol>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] font-semibold text-muted">
          <li className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded bg-success-soft" /> Ko&apos;rildi
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded bg-accent" /> Joriy
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded bg-track" /> Ko&apos;rilmagan
          </li>
        </ul>
        <p className="rounded-xl bg-accent-soft px-3.5 py-3 text-[13px] leading-5 font-medium text-ink">Tilni almashtirganda tanlangan savol saqlanadi.</p>
      </section>
    </div>
  );
}
