import { parsePayload } from '@/lib/exam/payload';
import type { Lang } from '@/lib/i18n/config';

// Admin panelda savolni ko'rsatish uchun umumiy yordamchilar (savol sahifasi va variant ko'rinishi bir xil ishlatadi).

type Localized = { stem_md?: string; payload?: unknown; solution_md?: string; mistake_note_md?: string };

export interface QuestionRow {
  type: 'y1' | 'y2' | 'o';
  stem_md: string;
  payload: unknown;
  solution_md: string | null;
  mistake_note_md: string | null;
  i18n: unknown;
}

/** "Tipik xato: ..." matn boshidagi yorliqni olib tashlaydi (panel o'z yorlig'ini qo'shadi: takrorlanmasin). */
export const cleanMistake = (s: string | null | undefined): string | null => {
  const t = (s ?? '').replace(/^\s*(tipik xato|типичная ошибка|typical mistake|tipik qate)\s*[:：.\-–—]\s*/i, '').trim();
  return t || null;
};

export const availableLangs = (row: Pick<QuestionRow, 'i18n'>): string[] => ['uz', ...Object.keys((row.i18n ?? {}) as Record<string, unknown>)];

/** Tanlangan tilda matn; tarjima bo'lmasa o'zbekchaga qaytadi. */
export function localize(row: QuestionRow, lang: Lang) {
  const tr = ((row.i18n ?? {}) as Record<string, Localized>)[lang];
  const pick = lang !== 'uz';
  const payloadRaw = (pick && tr?.payload) || row.payload;
  let payload: ReturnType<typeof parsePayload> | null = null;
  let payloadError: string | null = null;
  try {
    payload = parsePayload(row.type, payloadRaw);
  } catch (e) {
    payloadError = e instanceof Error ? e.message : String(e);
  }
  return {
    stem: (pick && tr?.stem_md) || row.stem_md,
    payload,
    payloadError,
    solution: (pick && tr?.solution_md) || row.solution_md,
    mistake: cleanMistake((pick && tr?.mistake_note_md) || row.mistake_note_md),
    translated: !pick || !!tr,
  };
}

/** Kalitni o'qiladigan matnga aylantiradi ("C", "1→C · 2→A", "a: 3/4 | 0.75"). */
export function describeKey(type: 'y1' | 'y2' | 'o', key: unknown): string {
  if (!key || typeof key !== 'object') return '—';
  const k = key as Record<string, unknown>;
  if (type === 'y1') return typeof k.correct === 'string' ? k.correct : '—';
  if (type === 'y2' && k.pairs && typeof k.pairs === 'object') {
    return Object.entries(k.pairs as Record<string, string>)
      .map(([n, v]) => `${n}→${v}`)
      .join(' · ');
  }
  if (type === 'o') {
    return (['a', 'b'] as const)
      .filter((p) => Array.isArray(k[p]))
      .map((p) => `${p}: ${(k[p] as unknown[]).join(' | ')}`)
      .join('   ');
  }
  return '—';
}

/** Foydalanuvchi javobini o'qiladigan matnga aylantiradi (describeKey bilan bir xil shakl). */
export function describeValue(type: 'y1' | 'y2' | 'o', value: unknown): string {
  if (value === null || value === undefined) return '—';
  if (type === 'y1') return typeof value === 'string' ? value : JSON.stringify(value);
  if (typeof value !== 'object') return String(value);
  const v = value as Record<string, unknown>;
  if (type === 'y2') {
    return Object.entries(v)
      .map(([n, x]) => `${n}→${String(x)}`)
      .join(' · ');
  }
  return (['a', 'b'] as const)
    .filter((p) => v[p] !== undefined && v[p] !== null && v[p] !== '')
    .map((p) => `${p}: ${String(v[p])}`)
    .join('   ') || '—';
}
