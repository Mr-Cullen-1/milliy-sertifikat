// Bosh sahifa (/) uchun toza hisob-kitoblar: variantlar holati, natijalar dinamikasi, grafik geometriyasi.
// Bazaga murojaat qilmaydi (testlanadi); ma'lumotni lib/home/load.server.ts yig'adi.
import type { LevelSpec } from '../exam/format';

// ---------------------------------------------------------------------------
// Test variantlari
// ---------------------------------------------------------------------------

export interface ExamLite {
  id: string;
  title: string;
}

export interface SubmittedLite {
  id: string;
  examId: string;
}

export interface ActiveLite {
  id: string;
  examId: string;
}

export interface VariantChip {
  examId: string;
  /** Belgidagi qisqa yozuv ("A") */
  label: string;
  title: string;
  /** kamida bir marta topshirilgan (yashil ✓) */
  done: boolean;
  /** hozirgi tanlov: davom etayotgan urinish yoki birinchi ishlanmagan variant */
  current: boolean;
  /** davom etayotgan urinish bor */
  inProgress: boolean;
  href: string;
}

export interface VariantAction {
  kind: 'resume' | 'view' | 'results';
  label: string;
  href: string;
}

export interface VariantsView {
  /** barcha ochiq variantlar (mavjud tartibda) */
  chips: VariantChip[];
  /** ko'rinadigan oyna (ko'pi bilan 6 ta, joriy tanlov kiradi) */
  visible: VariantChip[];
  doneCount: number;
  total: number;
  action: VariantAction | null;
}

export const VISIBLE_VARIANTS = 6;

/** "Variant A" -> "A"; boshqacha nom bo'lsa birinchi 2 belgi (katta harf). */
export function variantLabel(title: string): string {
  const m = /^\s*variant\s+(\S{1,3})\s*$/i.exec(title);
  if (m) return m[1].toUpperCase();
  return Array.from(title.trim()).slice(0, 2).join('').toUpperCase() || '?';
}

/** Ko'rinadigan oyna: 6 tadan oshsa ham joriy tanlov ichida bo'ladi, tartib saqlanadi. */
export function visibleWindow<T>(items: T[], currentIndex: number, size = VISIBLE_VARIANTS): T[] {
  if (items.length <= size) return items;
  const start = currentIndex < size ? 0 : Math.min(currentIndex - (size - 2), items.length - size);
  return items.slice(start, start + size);
}

/**
 * exams: ishtirokchiga ochiq variantlar (RLS) mavjud tartibda.
 * submitted: topshirilgan barcha urinishlar (eng yangisi birinchi). active: muddati o'tmagan davom etayotgan urinishlar (eng yangisi birinchi).
 * labels: tugma yozuvlari (tarjima).
 */
export function buildVariants(
  exams: ExamLite[],
  submitted: SubmittedLite[],
  active: ActiveLite[],
  labels: { view: (label: string) => string; resume: (label: string) => string; results: string },
): VariantsView {
  const lastDone = new Map<string, string>();
  for (const s of submitted) if (!lastDone.has(s.examId)) lastDone.set(s.examId, s.id);
  const activeByExam = new Map<string, string>();
  for (const a of active) if (!activeByExam.has(a.examId)) activeByExam.set(a.examId, a.id);

  // Davom etayotgan urinish ustuvor (eng yangisi), bo'lmasa birinchi ishlanmagan variant
  const examIds = new Set(exams.map((e) => e.id));
  const activeExam = active.find((a) => examIds.has(a.examId))?.examId;
  const currentId = activeExam ?? exams.find((e) => !lastDone.has(e.id))?.id ?? null;

  const chips: VariantChip[] = exams.map((e) => {
    const done = lastDone.has(e.id);
    const attempt = activeByExam.get(e.id);
    const href = done ? `/attempts/${lastDone.get(e.id)}/result` : attempt ? `/attempts/${attempt}` : `/exams/${e.id}`;
    return { examId: e.id, label: variantLabel(e.title), title: e.title, done, current: e.id === currentId, inProgress: attempt !== undefined, href };
  });
  const currentIndex = chips.findIndex((c) => c.current);
  const current = currentIndex >= 0 ? chips[currentIndex] : null;

  let action: VariantAction | null = null;
  if (current) {
    const attempt = activeByExam.get(current.examId);
    action = attempt
      ? { kind: 'resume', label: labels.resume(current.label), href: `/attempts/${attempt}` }
      : { kind: 'view', label: labels.view(current.label), href: `/exams/${current.examId}` };
  } else if (chips.length > 0) {
    action = { kind: 'results', label: labels.results, href: '/history' };
  }

  return {
    chips,
    visible: visibleWindow(chips, currentIndex),
    doneCount: chips.filter((c) => c.done).length,
    total: chips.length,
    action,
  };
}

// ---------------------------------------------------------------------------
// Natijalarim: so'nggi natija, o'zgarish, keyingi daraja
// ---------------------------------------------------------------------------

export interface ResultLite {
  id: string;
  score: number;
  level: string | null;
  /** topshirilgan vaqt (ISO) */
  submittedAt: string;
}

export const TREND_POINTS = 5;

export interface NextLevel {
  code: string;
  /** chegaragacha qolgan ball (0,1 aniqlikda) */
  left: number;
}

export interface TrendView {
  /** oxirgi beshtagacha natija, eski -> yangi */
  points: ResultLite[];
  last: ResultLite;
  /** so'nggi ikki natija farqi; bitta natija bo'lsa null */
  delta: number | null;
  /** keyingi daraja; eng yuqori darajada yoki chegaralar yo'q bo'lsa null */
  next: NextLevel | null;
  /** eng yuqori darajaga erishilgan */
  atTop: boolean;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** levels: konfiguratsiyadagi daraja chegaralari (tartib muhim emas). Eng yuqori darajada keyingi chegara yo'q (uydirilmaydi). */
export function nextLevelFor(score: number, levels: LevelSpec[]): { next: NextLevel | null; atTop: boolean } {
  if (levels.length === 0) return { next: null, atTop: false };
  const asc = [...levels].sort((a, b) => a.min - b.min);
  const above = asc.find((l) => l.min > score);
  if (!above) return { next: null, atTop: true };
  return { next: { code: above.code, left: round1(above.min - score) }, atTop: false };
}

/** results: topshirilgan, balli urinishlar (eski -> yangi). */
export function buildTrend(results: ResultLite[], levels: LevelSpec[]): TrendView | null {
  if (results.length === 0) return null;
  const points = results.slice(-TREND_POINTS);
  const last = points[points.length - 1];
  const prev = points.length > 1 ? points[points.length - 2] : null;
  const { next, atTop } = nextLevelFor(last.score, levels);
  return { points, last, delta: prev ? round1(last.score - prev.score) : null, next, atTop };
}

// ---------------------------------------------------------------------------
// Grafik geometriyasi (viewBox 384 x 173; maket bilan bir xil o'lchamlar)
// ---------------------------------------------------------------------------

export const CHART = { W: 384, H: 173, left: 28, right: 352, top: 32, bottom: 133, base: 134, labelY: 162, handle: 33 / 81 } as const;

export interface ChartPoint {
  x: number;
  y: number;
  score: number;
}

export interface ChartGeometry {
  points: ChartPoint[];
  /** ball oralig'i (grafik o'qi) */
  domain: [number, number];
  line: string;
  /** chiziq ostidagi yuza (kamida 2 nuqtada); bitta nuqtada bo'sh */
  area: string;
}

const f = (n: number) => String(Math.round(n * 1000) / 1000);

/** Ball oralig'i: 5 ga yaxlitlangan, kamida 10 ball kenglikda, 0..max ichida. */
export function chartDomain(scores: number[], max: number): [number, number] {
  let lo = Math.max(0, Math.floor((Math.min(...scores) - 1) / 5) * 5);
  let hi = Math.min(max, Math.ceil((Math.max(...scores) + 1) / 5) * 5);
  while (hi - lo < 10 && (hi < max || lo > 0)) {
    if (hi < max) hi = Math.min(max, hi + 5);
    if (hi - lo < 10 && lo > 0) lo = Math.max(0, lo - 5);
  }
  return [lo, hi];
}

export function chartGeometry(scores: number[], max: number): ChartGeometry {
  const [lo, hi] = chartDomain(scores, max);
  const n = scores.length;
  const step = n > 1 ? (CHART.right - CHART.left) / (n - 1) : 0;
  const y = (s: number) => CHART.top + ((hi - s) / (hi - lo)) * (CHART.bottom - CHART.top);
  const points = scores.map((score, i) => ({ x: n > 1 ? CHART.left + i * step : (CHART.left + CHART.right) / 2, y: y(score), score }));

  let line = `M${f(points[0].x)} ${f(points[0].y)}`;
  for (let i = 1; i < n; i++) {
    const a = points[i - 1];
    const b = points[i];
    const h = step * CHART.handle;
    line += ` C${f(a.x + h)} ${f(a.y)} ${f(b.x - h)} ${f(b.y)} ${f(b.x)} ${f(b.y)}`;
  }
  const area = n > 1 ? `${line}V${CHART.base}H${f(points[0].x)}Z` : '';
  return { points, domain: [lo, hi], line, area };
}
