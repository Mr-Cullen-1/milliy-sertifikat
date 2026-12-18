import type { Lang } from '../i18n/config';

// Grafik tagidagi qisqa sana ("2 dek"). Oy nomlari lug'atdan tashqarida: faqat shu yerda kerak.
const MONTHS: Record<Lang, readonly string[]> = {
  uz: ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'],
  kaa: ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'],
  ru: ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

// Server vaqt mintaqasidan qat'i nazar, kun O'zbekiston vaqti bilan (tun yarimidan keyin boshqa kun chiqmasin)
const PARTS = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tashkent', day: 'numeric', month: 'numeric' });

/** ISO vaqt -> "2 dek" (O'zbekiston vaqti bilan). Noto'g'ri sana bo'sh qator beradi. */
export function shortDate(iso: string, lang: Lang): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const parts = PARTS.formatToParts(d);
  const day = Number(parts.find((p) => p.type === 'day')?.value);
  const month = Number(parts.find((p) => p.type === 'month')?.value);
  const name = MONTHS[lang][month - 1];
  return day && name ? `${day} ${name}` : '';
}

/** ISO vaqt -> "17 dek 2026" (O'zbekiston vaqti bilan). */
export function dateWithYear(iso: string, lang: Lang): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const year = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tashkent', year: 'numeric' }).format(d);
  const s = shortDate(iso, lang);
  return s ? `${s} ${year}` : '';
}
