// /exams sahifasi uchun toza hisob-kitob: variant kartalari holati. Bazaga murojaat qilmaydi (testlanadi).
import { variantLabel } from '@/lib/home/derive';

export interface ExamRow {
  id: string;
  title: string;
  minutes: number;
}
export interface SubmittedRow {
  id: string;
  examId: string;
  score: number | null;
  submittedAt: string;
}
export interface ActiveRow {
  id: string;
  examId: string;
}

export type ExamState = 'done' | 'active' | 'next' | 'new';

export interface ExamCard {
  id: string;
  title: string;
  label: string;
  minutes: number;
  /** kamida bir marta topshirilgan (tab: Topshirilgan) */
  done: boolean;
  /** davom etayotgan urinish */
  activeAttemptId: string | null;
  state: ExamState;
  /** oxirgi topshirilgan urinish (tahlil havolasi va ball) */
  last: { id: string; score: number | null } | null;
}

export interface ExamsView {
  cards: ExamCard[];
  doneCount: number;
  total: number;
  percent: number;
}

/**
 * Har variant bir marta sanaladi (qayta topshirilgani ham). Holat ustuvorligi: davom etayotgan urinish > navbatdagi (birinchi ishlanmagan) > topshirilgan > yangi.
 * Eski natija qayta topshirish boshlanganda ham saqlanadi (last = eng oxirgi topshirilgan urinish).
 */
export function buildExams(exams: ExamRow[], submitted: SubmittedRow[], active: ActiveRow[]): ExamsView {
  const lastByExam = new Map<string, SubmittedRow>();
  for (const s of [...submitted].sort((a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt))) if (!lastByExam.has(s.examId)) lastByExam.set(s.examId, s);
  const activeByExam = new Map(active.map((a) => [a.examId, a.id]));

  const firstUntouched = exams.find((e) => !lastByExam.has(e.id) && !activeByExam.has(e.id))?.id ?? null;
  const cards = exams.map<ExamCard>((e) => {
    const last = lastByExam.get(e.id);
    const activeAttemptId = activeByExam.get(e.id) ?? null;
    const state: ExamState = activeAttemptId ? 'active' : e.id === firstUntouched ? 'next' : last ? 'done' : 'new';
    return {
      id: e.id,
      title: e.title,
      label: variantLabel(e.title),
      minutes: e.minutes,
      done: !!last,
      activeAttemptId,
      state,
      last: last ? { id: last.id, score: last.score } : null,
    };
  });
  const doneCount = cards.filter((c) => c.done).length;
  const total = cards.length;
  return { cards, doneCount, total, percent: total === 0 ? 0 : Math.round((doneCount / total) * 100) };
}
