import 'server-only';
import { rateLimit } from '../security/rate-limit';
import { createAdminClient } from '../supabase/admin';
import { finalizeAttempt } from './finalize';
import { createSupabaseExamStore } from './supabase-store';

export interface SweepResult {
  /** yakunlangan (ballangan) urinishlar */
  finalized: number;
  /** yakunlab bo'lmaganlar (keyingi chaqiruvda qayta uriniladi) */
  failed: number;
}

/**
 * Muddati o'tgan, lekin hech kim ochmagani uchun yopilmay qolgan urinishlarni yakunlaydi va ballaydi.
 * Muddatni baribir DB soati hal qiladi (close_attempt only_if_expired), shuning uchun ilova soati biroz og'sa ham
 * muddati o'tmagan urinishga tegilmaydi. Yopilgan, lekin ballsiz qolganlari ham (yarimda uzilgan) tugatiladi.
 * Idempotent: parallel chaqiruvlar bir-biriga halaqit bermaydi (ball bir marta yoziladi).
 */
export async function sweepExpiredAttempts(limit = 50): Promise<SweepResult> {
  const db = createAdminClient();
  const store = createSupabaseExamStore(db);
  const cutoff = new Date(Date.now() - 5_000).toISOString();

  const [expired, unscored] = await Promise.all([
    db.from('attempts').select('id').eq('status', 'in_progress').lt('deadline_at', cutoff).order('deadline_at').limit(limit),
    db.from('attempts').select('id').eq('status', 'submitted').is('raw_score', null).limit(limit),
  ]);
  if (expired.error) throw new Error(`attempts: ${expired.error.message}`);
  if (unscored.error) throw new Error(`attempts: ${unscored.error.message}`);

  const ids = [...new Set([...(expired.data ?? []), ...(unscored.data ?? [])].map((a) => a.id))].slice(0, limit);
  const out: SweepResult = { finalized: 0, failed: 0 };
  for (const id of ids) {
    try {
      const r = await finalizeAttempt(store, id, { onlyIfExpired: true });
      if (r.status === 'submitted') out.finalized++;
      else out.failed++;
    } catch (e) {
      out.failed++;
      console.error('sweepExpiredAttempts:', id, e instanceof Error ? e.message : e);
    }
  }
  return out;
}

/**
 * Sahifa yuklanganda fon rejimida chaqiriladi (`after`): daqiqasiga bir martadan ko'p tozalamaydi.
 * Tashqi rejalashtirgich (cron) bo'lmasa ham tashlab ketilgan urinishlar sayt ishlatilganda yakunlanadi.
 */
export async function sweepExpiredThrottled(): Promise<void> {
  try {
    if (!(await rateLimit('sweep:expired', 1, 60))) return;
    await sweepExpiredAttempts(25);
  } catch (e) {
    console.error('sweepExpiredThrottled:', e instanceof Error ? e.message : e);
  }
}
