import 'server-only';
import { z } from 'zod';
import { isAnswered } from '@/lib/exam/answer-state';
import { mistakeSchema, savedSchema } from '@/lib/exam/stats';
import type { Lang } from '@/lib/i18n/config';
import { topicName } from '@/lib/i18n/topics';
import { feedbackImmediately } from '@/lib/practice/config';
import { isRevealed, practiceListRowSchema, practiceStateSchema } from '@/lib/practice/state';
import { answerValueOf, parseItems } from '@/lib/practice/view';
import { createClient } from '@/lib/supabase/server';
import type { ActiveLite, ExamLite, ResultLite, SubmittedLite } from './derive';

export interface HomePractice {
  id: string;
  /** mashq mavzusi: mazmun elementi yoki bo'lim kodi (tarjima kalitlari uchun) */
  topic: { kind: 'element'; code: string } | { kind: 'block'; blockId: number };
  answered: number;
  total: number;
}

export interface HomeReview {
  mistakes: { count: number; topBlockId: number | null; topBlockCount: number };
  saved: { count: number; lastTopicName: string | null };
}

export interface HomeRaw {
  exams: ExamLite[];
  submitted: SubmittedLite[];
  active: ActiveLite[];
  results: ResultLite[];
  practice: HomePractice | null;
  review: HomeReview;
}

/**
 * Bosh sahifa ma'lumoti: faqat joriy ishtirokchining o'z yozuvlari (RLS va auth.uid() RPC'lari).
 * Hech narsa yozmaydi: yangi urinish yoki mashq ochilmaydi, muddati o'tgan urinishlar bu yerda yopilmaydi.
 * Asosiy so'rovlar (variantlar, urinishlar) xato bo'lsa xatoni ko'taradi; qo'shimcha bloklar (mashq, takrorlash) xatoda bo'sh holatga tushadi.
 */
export async function loadHomeData(lang: Lang): Promise<HomeRaw> {
  const supabase = await createClient();
  const [exams, attempts, practice, review] = await Promise.all([
    // /exams bilan bir xil so'rov: RLS ishtirokchiga ochiq variantlarni qoldiradi
    supabase
      .from('exams')
      .select('id, title')
      .in('status', ['published', 'draft', 'archived'])
      .order('sort')
      .order('published_at', { ascending: false }),
    supabase
      .from('attempts')
      .select('id, exam_id, status, scaled_score, level, submitted_at, started_at, deadline_at')
      .order('started_at', { ascending: false })
      .limit(500),
    loadPractice().catch(() => null),
    loadReview(lang).catch((): HomeReview => ({ mistakes: { count: 0, topBlockId: null, topBlockCount: 0 }, saved: { count: 0, lastTopicName: null } })),
  ]);
  for (const r of [exams, attempts]) if (r.error) throw new Error(`home: ${r.error.message}`);

  const rows = attempts.data ?? [];
  const now = Date.now();
  const submittedRows = rows
    .filter((a) => a.status === 'submitted' && a.submitted_at)
    .sort((a, b) => Date.parse(b.submitted_at!) - Date.parse(a.submitted_at!));

  return {
    exams: (exams.data ?? []).map((e) => ({ id: e.id, title: e.title })),
    submitted: submittedRows.map((a) => ({ id: a.id, examId: a.exam_id })),
    active: rows.filter((a) => a.status === 'in_progress' && Date.parse(a.deadline_at) > now).map((a) => ({ id: a.id, examId: a.exam_id })),
    // Natijalar tarixi (/history) bilan bir xil shart: balli topshirilgan urinishlar, eski -> yangi
    results: submittedRows
      .filter((a) => a.scaled_score !== null)
      .reverse()
      .map((a) => ({ id: a.id, score: Number(a.scaled_score), level: a.level, submittedAt: a.submitted_at! })),
    practice,
    review,
  };
}

/** Oxirgi tugallanmagan (muddati o'tmagan) mashq va undagi haqiqiy javoblar soni. */
async function loadPractice(): Promise<HomePractice | null> {
  const supabase = await createClient();
  const list = await supabase.rpc('list_my_practice', { p_limit: 8 });
  const rows = z.array(practiceListRowSchema).catch([]).parse(list.data ?? []);
  const candidates = rows.filter((r) => r.status === 'in_progress').slice(0, 3);

  for (const c of candidates) {
    const res = await supabase.rpc('get_practice_state', { p_session: c.id, p_lang: 'uz' });
    const parsed = practiceStateSchema.safeParse(res.data);
    if (!parsed.success) continue;
    const { session, items, answers } = parsed.data;
    // Taymer tugagan mashq endi davom ettirilmaydi (uni mashq sahifasi yakunlaydi)
    if (session.deadline_at && Date.parse(session.deadline_at) <= Date.parse(session.server_now)) continue;

    const parsedItems = parseItems(items);
    if (parsedItems.length === 0) continue;
    const answerOf = new Map(answers.map((a) => [a.question_id, a]));
    // Mashq ekranidagi hisob bilan bir xil: javob kiritilgan yoki tekshirilgan savol
    const answered = parsedItems.filter((it) => {
      const a = answerOf.get(it.question_id);
      return isAnswered(it.type, answerValueOf(it.type, a)) || (feedbackImmediately(session.mode) && isRevealed(a));
    }).length;
    return {
      id: session.id,
      topic: session.element_code ? { kind: 'element', code: session.element_code } : { kind: 'block', blockId: session.block_id },
      answered,
      total: parsedItems.length,
    };
  }
  return null;
}

/** Xatolar daftari va saqlangan savollar: sahifalardagi (/mistakes, /saved) bilan bir xil RPC'lar. */
async function loadReview(lang: Lang): Promise<HomeReview> {
  const supabase = await createClient();
  const [mistakesRes, savedRes] = await Promise.all([supabase.rpc('get_my_mistakes', { p_lang: lang }), supabase.rpc('get_my_saved', { p_lang: lang })]);
  const mistakes = z.array(mistakeSchema).catch([]).parse(mistakesRes.data ?? []);
  const saved = z.array(savedSchema).catch([]).parse(savedRes.data ?? []);

  const perBlock = new Map<number, number>();
  for (const m of mistakes) perBlock.set(m.block_id, (perBlock.get(m.block_id) ?? 0) + 1);
  // Eng ko'p xato bo'lim; teng bo'lsa bo'lim tartibida birinchisi
  const top = [...perBlock.entries()].sort(([ab, ac], [bb, bc]) => bc - ac || ab - bb)[0];
  // get_my_saved saqlangan vaqt bo'yicha kamayish tartibida: birinchisi oxirgi saqlangani
  const lastTopicId = saved[0]?.topic_id ?? null;
  let lastTopicName: string | null = null;
  if (lastTopicId !== null) {
    const { data } = await supabase.from('topics').select('name_uz').eq('id', lastTopicId).maybeSingle();
    lastTopicName = topicName(lastTopicId, lang, data?.name_uz);
  }
  return {
    mistakes: { count: mistakes.length, topBlockId: top?.[0] ?? null, topBlockCount: top?.[1] ?? 0 },
    saved: { count: saved.length, lastTopicName },
  };
}
