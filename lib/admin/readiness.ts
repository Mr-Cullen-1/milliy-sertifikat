import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';

export interface Readiness {
  /** exam_items soni */
  items: number;
  /** savollar qamrab olgan mazmun bo'limlari soni */
  blocks: number;
  /** javob kaliti bor topshiriqlar */
  keys: number;
}

export const READY = { items: 45, blocks: 7 } as const;

/** Qoralama variantlar uchun nashrga tayyorlik: topshiriqlar, bo'limlar va kalitlar soni (staff RLS orqali o'qiladi). */
export async function loadReadiness(supabase: SupabaseClient<Database>, examIds: string[]): Promise<Record<string, Readiness>> {
  const out: Record<string, Readiness> = {};
  if (examIds.length === 0) return out;
  const { data: items, error } = await supabase.from('exam_items').select('exam_id, question_id, questions(block_id)').in('exam_id', examIds);
  if (error) throw new Error(`readiness: ${error.message}`);
  const qIds = [...new Set((items ?? []).map((i) => i.question_id))];
  const { data: keys, error: kErr } = qIds.length ? await supabase.from('question_keys').select('question_id').in('question_id', qIds) : { data: [], error: null };
  if (kErr) throw new Error(`readiness keys: ${kErr.message}`);
  const keyed = new Set((keys ?? []).map((k) => k.question_id));
  for (const id of examIds) out[id] = { items: 0, blocks: 0, keys: 0 };
  const blocks: Record<string, Set<number>> = {};
  for (const it of items ?? []) {
    const r = out[it.exam_id]!;
    r.items += 1;
    if (keyed.has(it.question_id)) r.keys += 1;
    const q = it.questions as { block_id: number } | { block_id: number }[] | null;
    const b = Array.isArray(q) ? q[0]?.block_id : q?.block_id;
    if (b != null) (blocks[it.exam_id] ??= new Set()).add(b);
  }
  for (const id of examIds) out[id]!.blocks = blocks[id]?.size ?? 0;
  return out;
}
