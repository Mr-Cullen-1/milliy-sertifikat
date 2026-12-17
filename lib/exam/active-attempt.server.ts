import 'server-only';
import { createClient } from '../supabase/server';
import { isAnswered } from './answer-state';
import { finalizeOwnAttempt } from './attempt.server';

export interface ActiveAttempt {
  id: string;
  title: string;
  /** muddatgacha taxminiy qolgan daqiqalar (kamida 1) */
  minutesLeft: number;
  answered: number;
  unanswered: number;
  flagged: number;
}

/**
 * Joriy ishtirokchining tugallanmagan (muddati o'tmagan) urinishi; yo'q bo'lsa null.
 * Muddati o'tgan urinishlarni shu yerda yopadi (ball hisoblanadi), shunda ishtirokchi natijani darrov ko'radi.
 * Qo'shimcha so'rovlar: urinishlar (RLS), javoblar va variant savollari soni.
 */
export async function loadActiveAttempt(): Promise<ActiveAttempt | null> {
  const supabase = await createClient();
  const { data: rows, error } = await supabase
    .from('attempts')
    .select('id, exam_id, deadline_at, exams(title)')
    .eq('status', 'in_progress')
    .order('started_at', { ascending: false })
    .limit(5);
  if (error || !rows?.length) return null;

  const now = Date.now();
  let active: (typeof rows)[number] | undefined;
  for (const r of rows) {
    if (Date.parse(r.deadline_at) > now) active ??= r;
    else await finalizeOwnAttempt(r.id, { onlyIfExpired: true }).catch(() => null);
  }
  if (!active) return null;

  const [answers, total] = await Promise.all([
    supabase.from('answers').select('value_json, flagged').eq('attempt_id', active.id),
    supabase.from('exam_items').select('question_id', { count: 'exact', head: true }).eq('exam_id', active.exam_id),
  ]);
  const list = answers.data ?? [];
  // Javob turi (y1: harf, y2/o: obyekt) qiymat shaklidan ma'lum: matn bo'lsa y1, aks holda obyekt
  const answered = list.filter((a) => isAnswered(typeof a.value_json === 'string' ? 'y1' : 'y2', a.value_json)).length;
  const items = total.count && total.count > 0 ? total.count : 45;
  const exam = Array.isArray(active.exams) ? active.exams[0] : active.exams;

  return {
    id: active.id,
    title: exam?.title ?? '',
    minutesLeft: Math.max(1, Math.ceil((Date.parse(active.deadline_at) - now) / 60_000)),
    answered,
    unanswered: Math.max(0, items - answered),
    flagged: list.filter((a) => a.flagged).length,
  };
}
