import { describe, expect, it } from 'vitest';
import { mathFormatV1 } from '../../config/exam-format.math-v1';
import { shortDate } from '../../lib/home/dates';
import { buildTrend, buildVariants, chartDomain, chartGeometry, nextLevelFor, variantLabel, visibleWindow, type ExamLite } from '../../lib/home/derive';
import { firstName, initials, shortName } from '../../lib/home/name';
import { bold, pluralKey, plain, richParts } from '../../lib/home/text';

const levels = mathFormatV1.scoring.levels;
const labels = { view: (v: string) => `view ${v}`, resume: (v: string) => `resume ${v}`, results: 'results' };
const exam = (l: string): ExamLite => ({ id: `e-${l}`, title: `Variant ${l}` });
const exams = ['A', 'B', 'C', 'D', 'E', 'F'].map(exam);

describe('variantlar (Test variantlari kartasi)', () => {
  it("topshirilganlari ✓, birinchi ishlanmagani joriy, harakat 'ko'rish' (taymer boshlanmaydi)", () => {
    const v = buildVariants(exams, [{ id: 'a1', examId: 'e-A' }, { id: 'b1', examId: 'e-B' }, { id: 'c1', examId: 'e-C' }], [], labels);
    expect(v.chips.map((c) => [c.label, c.done, c.current])).toEqual([
      ['A', true, false], ['B', true, false], ['C', true, false], ['D', false, true], ['E', false, false], ['F', false, false],
    ]);
    expect(v.doneCount).toBe(3);
    expect(v.total).toBe(6);
    expect(v.action).toEqual({ kind: 'view', label: 'view D', href: '/exams/e-D' });
    // ✓ ni tanlash oxirgi topshirilgan natijani ochadi, ishlanmagani variant sahifasini
    expect(v.chips[0].href).toBe('/attempts/a1/result');
    expect(v.chips[4].href).toBe('/exams/e-E');
  });

  it("bir variant bir necha marta topshirilsa bir marta sanaladi; oxirgi natija ochiladi (eng yangisi birinchi)", () => {
    const v = buildVariants(exams.slice(0, 2), [{ id: 'new', examId: 'e-A' }, { id: 'old', examId: 'e-A' }], [], labels);
    expect(v.doneCount).toBe(1);
    expect(v.chips[0].href).toBe('/attempts/new/result');
    expect(v.chips[1].current).toBe(true);
  });

  it("davom etayotgan urinish ustuvor; qayta topshirishda eski ✓ saqlanadi", () => {
    const v = buildVariants(exams, [{ id: 'a1', examId: 'e-A' }], [{ id: 'att-A', examId: 'e-A' }], labels);
    expect(v.chips[0]).toMatchObject({ done: true, current: true, inProgress: true, href: '/attempts/a1/result' });
    expect(v.chips[1].current).toBe(false);
    expect(v.action).toEqual({ kind: 'resume', label: 'resume A', href: '/attempts/att-A' });
  });

  it("ishlanmagan variantda davom etayotgan urinish bo'lsa 'davom ettirish' va /attempts/[id]", () => {
    const v = buildVariants(exams, [{ id: 'a1', examId: 'e-A' }], [{ id: 'att-C', examId: 'e-C' }], labels);
    expect(v.chips[2]).toMatchObject({ done: false, current: true, inProgress: true, href: '/attempts/att-C' });
    expect(v.action?.href).toBe('/attempts/att-C');
  });

  it("hammasi tugagan: belgilar saqlanadi, natijalarni ko'rish taklif qilinadi", () => {
    const v = buildVariants(exams, exams.map((e, i) => ({ id: `r${i}`, examId: e.id })), [], labels);
    expect(v.chips.every((c) => c.done && !c.current)).toBe(true);
    expect(v.action).toEqual({ kind: 'results', label: 'results', href: '/history' });
  });

  it("ochiq variant yo'q: harakat ham yo'q", () => {
    const v = buildVariants([], [], [], labels);
    expect(v).toMatchObject({ total: 0, doneCount: 0, action: null, visible: [] });
  });

  it("6 tadan ko'p: joriy tanlov ko'rinadi, tartib saqlanadi", () => {
    const many = 'ABCDEFGHIJ'.split('').map(exam);
    const done = many.slice(0, 8).map((e, i) => ({ id: `r${i}`, examId: e.id }));
    const v = buildVariants(many, done, [], labels);
    expect(v.visible).toHaveLength(6);
    expect(v.visible.some((c) => c.current)).toBe(true);
    expect(v.visible.map((c) => c.label)).toEqual(['E', 'F', 'G', 'H', 'I', 'J']);
    expect(visibleWindow(many, 0).map((c) => c.id)).toEqual(many.slice(0, 6).map((c) => c.id));
    expect(visibleWindow(many, 9)).toHaveLength(6);
  });

  it('belgi yozuvi: "Variant A" -> A, boshqa nom -> birinchi 2 harf', () => {
    expect(variantLabel('Variant a')).toBe('A');
    expect(variantLabel('Variant 12')).toBe('12');
    expect(variantLabel('Namuna')).toBe('NA');
    expect(variantLabel('   ')).toBe('?');
  });
});

describe('natijalar dinamikasi (Natijalarim kartasi)', () => {
  const r = (id: string, score: number, level: string | null = null) => ({ id, score, level, submittedAt: '2026-12-02T10:00:00Z' });

  it("tarix bo'sh bo'lsa null", () => {
    expect(buildTrend([], levels)).toBeNull();
  });

  it("bitta natijada o'zgarish ko'rsatilmaydi (soxta o'sish yo'q)", () => {
    const t = buildTrend([r('1', 52.4, 'C+')], levels)!;
    expect(t.delta).toBeNull();
    expect(t.points).toHaveLength(1);
  });

  it("o'zgarish so'nggi ikki natijadan; ko'pi bilan oxirgi 5 ta, eski -> yangi", () => {
    const t = buildTrend([r('0', 10), r('1', 48.5), r('2', 54.8), r('3', 52.6), r('4', 58.4), r('5', 63.2, 'B+')], levels)!;
    expect(t.points.map((p) => p.id)).toEqual(['1', '2', '3', '4', '5']);
    expect(t.delta).toBe(4.8);
    expect(t.last.level).toBe('B+');
    expect(buildTrend([r('1', 60), r('2', 57.5)], levels)!.delta).toBe(-2.5);
    expect(buildTrend([r('1', 60), r('2', 60)], levels)!.delta).toBe(0);
  });

  it("keyingi daraja konfiguratsiyadan: 63,2 -> A gacha 1,8", () => {
    expect(nextLevelFor(63.2, levels)).toEqual({ next: { code: 'A', left: 1.8 }, atTop: false });
    expect(nextLevelFor(60, levels).next).toEqual({ code: 'A', left: 5 });
    expect(nextLevelFor(30, levels).next).toEqual({ code: 'C', left: 16 });
    expect(nextLevelFor(69.9, levels).next).toEqual({ code: 'A+', left: 0.1 });
  });

  it("A+ darajasida keyingi chegara uydirilmaydi", () => {
    expect(nextLevelFor(70, levels)).toEqual({ next: null, atTop: true });
    expect(nextLevelFor(74.5, levels)).toEqual({ next: null, atTop: true });
    expect(buildTrend([r('1', 71)], levels)!.next).toBeNull();
  });
});

describe('grafik geometriyasi (maket bilan bir xil)', () => {
  it('maket namunasi: x 28..352, y qiymatlari maketdagi bilan mos', () => {
    const g = chartGeometry([48.5, 54.8, 52.6, 58.4, 63.2], 75);
    expect(g.domain).toEqual([45, 65]);
    expect(g.points.map((p) => p.x)).toEqual([28, 109, 190, 271, 352]);
    const ys = g.points.map((p) => Math.round(p.y * 1000) / 1000);
    expect(ys[0]).toBeCloseTo(115.325, 2);
    expect(ys[1]).toBeCloseTo(83.51, 2);
    expect(ys[2]).toBeCloseTo(94.62, 2);
    expect(ys[3]).toBeCloseTo(65.33, 2);
    expect(ys[4]).toBeCloseTo(41.09, 2);
    expect(g.line.startsWith('M28 115.325 C61 115.325')).toBe(true);
    expect(g.area.endsWith('V134H28Z')).toBe(true);
  });

  it("bitta nuqta: markazda, chiziq va yuza yo'q", () => {
    const g = chartGeometry([55], 75);
    expect(g.points[0].x).toBe(190);
    expect(g.area).toBe('');
    expect(g.line).toBe(`M190 ${g.points[0].y}`);
  });

  it("oraliq 0..75 ichida va kamida 10 ball", () => {
    expect(chartDomain([74, 75], 75)).toEqual([65, 75]);
    expect(chartDomain([0, 1], 75)).toEqual([0, 10]);
    expect(chartDomain([52, 52], 75)).toEqual([50, 60]);
    for (const s of [[3], [40, 41], [70, 75]]) {
      const [lo, hi] = chartDomain(s, 75);
      expect(lo).toBeGreaterThanOrEqual(0);
      expect(hi).toBeLessThanOrEqual(75);
      expect(hi - lo).toBeGreaterThanOrEqual(10);
    }
  });
});

describe('sana, ism va matn yordamchilari', () => {
  it("sana O'zbekiston vaqti bilan, til bo'yicha oy nomi", () => {
    expect(shortDate('2026-12-02T10:00:00Z', 'uz')).toBe('2 dek');
    expect(shortDate('2026-12-02T10:00:00Z', 'ru')).toBe('2 дек');
    expect(shortDate('2026-12-02T10:00:00Z', 'en')).toBe('2 Dec');
    // 20:00 UTC = 01:00 ertasi kuni Toshkentda
    expect(shortDate('2026-12-31T20:00:00Z', 'uz')).toBe('1 yan');
    expect(shortDate('yaroqsiz', 'uz')).toBe('');
  });

  it('ism shakllari', () => {
    expect(firstName('Madina Rahimova')).toBe('Madina');
    expect(shortName('Madina Rahimova')).toBe('Madina R.');
    expect(initials('Madina Rahimova')).toBe('MR');
    expect(shortName('  Ali  ')).toBe('Ali');
    expect(initials('Ali')).toBe('A');
    expect(initials('oʻtkir bek')).toBe('OB');
    expect(initials('')).toBe('?');
    expect(shortName('Anna Maria de la Cruz')).toBe('Anna C.');
  });

  it('qalin matn bo\'laklari va ko\'plik shakllari', () => {
    expect(richParts(`A ${bold('B')} C`)).toEqual([{ text: 'A ', bold: false }, { text: 'B', bold: true }, { text: ' C', bold: false }]);
    expect(plain(`A ${bold('B')}`)).toBe('A B');
    expect(richParts('oddiy')).toEqual([{ text: 'oddiy', bold: false }]);
    expect([1, 2, 5, 21].map((n) => pluralKey('ru', n))).toEqual(['One', 'Few', 'Many', 'One']);
    expect(pluralKey('ru', 4.8)).toBe('Other');
    expect([1, 2].map((n) => pluralKey('en', n))).toEqual(['One', 'Other']);
    expect(pluralKey('uz', 3)).toBe('Other');
  });
});
