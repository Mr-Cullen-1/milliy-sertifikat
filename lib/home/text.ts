import type { Lang } from '../i18n/config';

const BOLD_OPEN = '\u0001';
const BOLD_CLOSE = '\u0002';

/** Tarjima matni ichidagi qiymatni qalin qilib belgilash: t(key, { topic: bold(name) }) -> richParts(...) bilan ajratiladi. */
export const bold = (value: string | number): string => `${BOLD_OPEN}${value}${BOLD_CLOSE}`;

export type RichPart = { text: string; bold: boolean };

/** bold() bilan belgilangan bo'laklarni ajratadi (JSX'da <strong> ga o'raladi); belgisiz matn bitta oddiy bo'lak. */
export function richParts(text: string): RichPart[] {
  const parts: RichPart[] = [];
  const re = new RegExp(`${BOLD_OPEN}([^${BOLD_CLOSE}]*)${BOLD_CLOSE}`, 'g');
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index), bold: false });
    parts.push({ text: m[1], bold: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), bold: false });
  return parts;
}

/** Belgilarni olib tashlangan oddiy matn (aria-label, title uchun). */
export const plain = (text: string): string => text.replaceAll(BOLD_OPEN, '').replaceAll(BOLD_CLOSE, '');

/** Til qoidasi bo'yicha son shakli (ru: bitta/ikki/ko'p; en: bitta/ko'p). Kasr son "other". */
export function pluralKey(lang: Lang, n: number): 'One' | 'Few' | 'Many' | 'Other' {
  const cat = new Intl.PluralRules(lang === 'kaa' ? 'uz' : lang).select(n);
  return cat === 'one' ? 'One' : cat === 'few' ? 'Few' : cat === 'many' ? 'Many' : 'Other';
}
