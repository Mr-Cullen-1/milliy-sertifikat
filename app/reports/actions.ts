'use server';

import { z } from 'zod';

export type ReportResult = { ok: true } | { ok: false; code: 'invalid' | 'limit' | 'unavailable' | 'auth' | 'error' };

const schema = z.object({
  questionId: z.uuid(),
  reason: z.enum(['wrong_key', 'wrong_text', 'wrong_translation', 'figure', 'other']),
  note: z.string().trim().max(500).optional(),
  context: z.enum(['attempt', 'practice', 'mistakes']),
});

/** «Savolda xato bor» xabari. Faqat o'zi ko'rgan savol; kuniga 30 tagacha (RPC tekshiradi). Takror xabar jim qabul qilinadi. */
export async function reportQuestionAction(input: unknown): Promise<ReportResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, code: 'invalid' };

  // Kech import: komponent testlarida (env siz) bu modul yuklanganda Supabase sozlamalari talab qilinmasin.
  const { createClient } = await import('@/lib/supabase/server');
  const supabase = await createClient();
  const { error } = await supabase.rpc('report_question', {
    p_question_id: parsed.data.questionId,
    p_reason: parsed.data.reason,
    p_note: parsed.data.note || undefined,
    p_source: 'web',
    p_context: parsed.data.context,
  });
  if (error) {
    const m = error.message;
    if (m.includes('report_limit')) return { ok: false, code: 'limit' };
    if (m.includes('question_not_available')) return { ok: false, code: 'unavailable' };
    if (m.includes('report_invalid')) return { ok: false, code: 'invalid' };
    if (m.includes('not_authenticated') || error.code === '28000' || error.code === '42501') return { ok: false, code: 'auth' };
    return { ok: false, code: 'error' };
  }
  return { ok: true };
}
