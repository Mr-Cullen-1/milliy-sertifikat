import { csvLine, fmtDateTime, isDay, strParam, uuidLike } from '@/lib/admin/format';
import { SUBMIT_REASON } from '@/lib/admin/labels';
import { attemptsPageSchema } from '@/lib/admin/schemas';
import { requireAdmin } from '@/lib/auth/admin';
import { audit } from '@/lib/security/audit';
import { rateLimit } from '@/lib/security/rate-limit';
import { createClient } from '@/lib/supabase/server';

const CHUNK = 200;
const MAX_ROWS = 10_000;

/** Natijalarni CSV qilib beradi (joriy filtrlar bilan). Faqat admin; shaxsiy ma'lumot bor, shuning uchun audit jurnaliga yoziladi. */
export async function GET(request: Request) {
  const admin = await requireAdmin({ adminOnly: true });
  if (!(await rateLimit(`export:${admin.id}`, 10, 600))) return new Response("Juda ko'p so'rov. Birozdan keyin urinib ko'ring.", { status: 429 });

  const sp = new URL(request.url).searchParams;
  const exam = sp.get('exam') ?? undefined;
  const status = sp.get('status');
  const from = strParam(sp.get('from') ?? undefined);
  const to = strParam(sp.get('to') ?? undefined);
  const args = {
    p_exam: uuidLike(exam) ? exam : undefined,
    p_status: status === 'submitted' || status === 'in_progress' ? status : undefined,
    p_search: strParam(sp.get('q') ?? undefined)?.slice(0, 60),
    p_from: isDay(from) ? from : undefined,
    p_to: isDay(to) ? to : undefined,
    p_hide_test: sp.get('hide_test') === '1',
  };

  const supabase = await createClient();
  const lines = [csvLine(['Ism', 'Telefon', 'Sinf', 'Variant', 'Holat', 'Xom ball', 'Maks. xom', 'Taxminiy ball (75)', 'Daraja', 'Sarflangan (daq)', 'Tab almashtirish', 'Sabab', 'Test hisob', 'Boshlangan', 'Topshirilgan'])];
  let total = 0;
  for (let offset = 0; offset < MAX_ROWS; offset += CHUNK) {
    const { data, error } = await supabase.rpc('admin_attempts', { ...args, p_limit: CHUNK, p_offset: offset });
    if (error) return new Response(`Xato: ${error.message}`, { status: 500 });
    const page = attemptsPageSchema.parse(data);
    for (const a of page.rows) {
      lines.push(
        csvLine([
          a.name,
          a.phone,
          a.grade,
          a.exam_code ?? a.exam_title,
          a.status === 'submitted' ? 'topshirgan' : 'jarayonda',
          a.raw_score,
          a.max_raw,
          a.scaled_score,
          a.level,
          a.submitted_at ? Math.round((Date.parse(a.submitted_at) - Date.parse(a.started_at)) / 60000) : '',
          a.tab_switches,
          a.submit_reason ? SUBMIT_REASON[a.submit_reason] : '',
          a.is_tester ? 'ha' : '',
          fmtDateTime(a.started_at),
          fmtDateTime(a.submitted_at),
        ]),
      );
    }
    total += page.rows.length;
    if (page.rows.length < CHUNK) break;
  }

  await audit(admin.id, 'export.attempts', 'attempts', undefined, { rows: total });
  // BOM: Excel UTF-8 ni to'g'ri ochishi uchun
  return new Response(`﻿${lines.join('\r\n')}\r\n`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="natijalar-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
