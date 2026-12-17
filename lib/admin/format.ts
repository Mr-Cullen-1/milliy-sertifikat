// Admin panel uchun sof yordamchilar (serverda ham, brauzerda ham ishlaydi).
// Barcha vaqtlar Asia/Tashkent bo'yicha: server UTC da ishlasa ham to'g'ri ko'rinadi.

const TZ = 'Asia/Tashkent';

const dtf = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function parts(iso: string): Record<string, string> | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const out: Record<string, string> = {};
  for (const p of dtf.formatToParts(d)) out[p.type] = p.value;
  return out;
}

/** 17.12.2026 14:05 */
export const fmtDateTime = (iso: string | null | undefined): string => {
  if (!iso) return '—';
  const p = parts(iso);
  return p ? `${p.day}.${p.month}.${p.year} ${p.hour}:${p.minute}` : '—';
};

/** 17.12.2026 */
export const fmtDate = (iso: string | null | undefined): string => {
  if (!iso) return '—';
  const p = parts(iso);
  return p ? `${p.day}.${p.month}.${p.year}` : '—';
};

/** 17.12 (grafik o'qi uchun); iso = YYYY-MM-DD */
export const fmtDayShort = (day: string): string => `${day.slice(8, 10)}.${day.slice(5, 7)}`;

/** Bugungi sana (Toshkent), YYYY-MM-DD */
export const todayTashkent = (): string => {
  const p = parts(new Date().toISOString())!;
  return `${p.year}-${p.month}-${p.day}`;
};

/** YYYY-MM-DD ga n kun qo'shadi (UTC arifmetikasi: DST yo'q) */
export const addDays = (day: string, n: number): string => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export const isDay = (v: string | undefined): v is string => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));

/** "12 daq" / "1 soat 5 daq" */
export const fmtMinutes = (min: number | null | undefined): string => {
  if (min === null || min === undefined) return '—';
  if (min < 60) return `${min} daq`;
  return `${Math.floor(min / 60)} soat ${min % 60} daq`;
};

/** soniyalar -> "1:05" */
export const fmtSeconds = (sec: number | null | undefined): string => {
  if (sec === null || sec === undefined) return '—';
  return `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;
};

export const pct = (part: number, whole: number): number | null => (whole > 0 ? Math.round((part / whole) * 100) : null);
export const fmtPct = (part: number, whole: number): string => {
  const v = pct(part, whole);
  return v === null ? '—' : `${v}%`;
};

/** Spreadsheet formula ineksiyasidan himoya (=, +, -, @, tab, CR) va CSV tirnoqlash */
export const csvCell = (v: unknown): string => {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const csvLine = (cells: unknown[]): string => cells.map(csvCell).join(',');

export const pageParam = (v: string | string[] | undefined): number => {
  const n = Number(typeof v === 'string' ? v : '1');
  return Number.isInteger(n) && n >= 1 && n <= 10_000 ? n : 1;
};

export const strParam = (v: string | string[] | undefined): string | undefined => (typeof v === 'string' && v !== '' ? v : undefined);

export const uuidLike = (v: string | undefined): v is string => !!v && /^[0-9a-f-]{36}$/i.test(v);

/** PostgREST embed: bitta yozuv yoki massiv bo'lib kelishi mumkin; birinchisini oladi. */
export const first = <T>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? (v[0] ?? null) : (v ?? null));

/** Telefon raqami: administrator va superadmin to'liq ko'radi; metodistga oxirgi 4 raqam (ro'yxatda shaxsiy ma'lumot ortiqcha ochilmasin). */
export const showPhone = (phone: string | null | undefined, isAdmin: boolean): string => {
  if (!phone) return '—';
  if (isAdmin) return phone;
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 4 ? `••• •• ${digits.slice(-4, -2)} ${digits.slice(-2)}` : '•••';
};

/** Butun son: mingliklar bo'sh joy bilan (2 486). */
export const fmtInt = (n: number | null | undefined): string => (n === null || n === undefined ? '—' : n.toLocaleString('ru-RU').replace(/\u00a0/g, '\u202f'));

/** Ball o'nlik vergul bilan: 68.4 -> "68,4". */
export const fmtScore = (n: number | null | undefined): string => (n === null || n === undefined ? '—' : String(Math.round(n * 10) / 10).replace('.', ','));

/** Vaqtning soat qismi (Toshkent): "14:32". */
export const fmtClock = (iso: string | null | undefined): string => (iso ? new Date(iso).toLocaleTimeString('ru-RU', { timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit' }) : '—');
