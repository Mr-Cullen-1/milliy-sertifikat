import { describe, expect, it } from 'vitest';
import { buildExams } from '@/lib/panel/exams';

const exams = ['A', 'B', 'C'].map((v) => ({ id: `e${v}`, title: `Variant ${v}`, minutes: 150 }));

describe('buildExams', () => {
  it('har variantni bir marta sanaydi va qayta topshirilganda eski natijani saqlaydi', () => {
    const v = buildExams(
      exams,
      [
        { id: 'a1', examId: 'eA', score: 50, submittedAt: '2026-12-01T10:00:00Z' },
        { id: 'a2', examId: 'eA', score: 60, submittedAt: '2026-12-05T10:00:00Z' },
      ],
      [],
    );
    expect(v.doneCount).toBe(1);
    expect(v.cards[0].last).toEqual({ id: 'a2', score: 60 });
    expect(v.cards[0].state).toBe('done');
    expect(v.cards[1].state).toBe('next');
    expect(v.cards[2].state).toBe('new');
  });

  it('davom etayotgan urinish ustuvor, lekin tugallangan belgisi yo‘qolmaydi', () => {
    const v = buildExams(exams, [{ id: 'a1', examId: 'eA', score: 55, submittedAt: '2026-12-01T10:00:00Z' }], [{ id: 'r1', examId: 'eA' }]);
    expect(v.cards[0].state).toBe('active');
    expect(v.cards[0].activeAttemptId).toBe('r1');
    expect(v.cards[0].done).toBe(true);
    expect(v.cards[0].last?.id).toBe('a1');
  });

  it('natijasiz hisob: hammasi ishlanmagan, birinchisi navbatdagi', () => {
    const v = buildExams(exams, [], []);
    expect(v.doneCount).toBe(0);
    expect(v.cards[0].state).toBe('next');
  });
});
