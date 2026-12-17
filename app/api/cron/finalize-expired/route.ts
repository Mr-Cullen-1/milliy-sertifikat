import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { sweepExpiredAttempts } from '@/lib/exam/sweep.server';

// Har so'rovda ishlaydi (keshlanmaydi).
export const dynamic = 'force-dynamic';

const digest = (s: string) => createHash('sha256').update(s).digest();

/**
 * Muddati o'tgan urinishlarni yakunlaydi. Tashqi rejalashtirgich (Vercel Cron, cron-job.org, GitHub Actions) har 5-10 daqiqada chaqiradi:
 *   GET /api/cron/finalize-expired   Authorization: Bearer <CRON_SECRET>
 * CRON_SECRET o'rnatilmagan bo'lsa marshrut o'chiq (503). Sayt ishlatilganda ham fon tozalash bor (lib/exam/sweep.server.ts).
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return NextResponse.json({ error: 'disabled' }, { status: 503 });
  const given = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '';
  if (!timingSafeEqual(digest(given), digest(secret))) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const result = await sweepExpiredAttempts(200);
  return NextResponse.json(result);
}
