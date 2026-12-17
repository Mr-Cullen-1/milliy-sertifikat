import { GRADES } from '@/config/participant';
import { csvLine, fmtDateTime, strParam } from '@/lib/admin/format';
import { platformLabel } from '@/lib/admin/labels';
import { participantsPageSchema } from '@/lib/admin/schemas';
import { requireAdmin } from '@/lib/auth/admin';
import { LANGS } from '@/lib/i18n/config';
import { audit } from '@/lib/security/audit';
import { rateLimit } from '@/lib/security/rate-limit';
import { createClient } from '@/lib/supabase/server';

const CHUNK = 200;
const MAX_ROWS = 10_000;
const oneOf = <T extends string>(list: readonly T[], v: string | undefined): T | undefined => list.find((x) => x === v);

/** Ishtirokchilarni CSV qilib beradi (joriy filtrlar bilan). Faqat admin; shaxsiy ma'lumot bor, shuning uchun audit jurnaliga yoziladi. */
export async function GET(request: Request) {
  const admin = await requireAdmin({ adminOnly: true });
  if (!(await rateLimit(`export:${admin.id}`, 10, 600))) return new Response("Juda ko'p so'rov. Birozdan keyin urinib ko'ring.", { status: 429 });

  const sp = new URL(request.url).searchParams;
  const get = (k: string) => strParam(sp.get(k) ?? undefined);
  const pro = get('pro');
  const args = {
    p_search: get('q')?.slice(0, 60),
    p_grade: GRADES.find((g) => g.value === get('grade'))?.value,
    p_lang: oneOf(LANGS, get('lang')),
    p_pro: pro === '1' ? true : pro === '0' ? false : undefined,
    p_tester: oneOf(['only', 'hide'] as const, get('tester')),
    p_platform: oneOf(['web', 'android', 'unknown'] as const, get('platform')),
    p_sort: oneOf(['attempts', 'best', 'last', 'name'] as const, get('sort')) ?? 'new',
  };

  const supabase = await createClient();
  const lines = [csvLine(['Ism familiya', 'Telefon', 'Sinf', 'Til', 'Platforma', 'Mock urinishlari', 'Mashq sessiyalari', 'Eng yaxshi ball', 'Oxirgi urinish', "Ro'yxatdan o'tgan", 'Rozilik', 'Pro', 'Test akkaunt'])];
  let total = 0;
  for (let offset = 0; offset < MAX_ROWS; offset += CHUNK) {
    const { data, error } = await supabase.rpc('admin_participants', { ...args, p_limit: CHUNK, p_offset: offset });
    if (error) return new Response(`Xato: ${error.message}`, { status: 500 });
    const page = participantsPageSchema.parse(data);
    for (const p of page.rows) {
      lines.push(
        csvLine([p.name, p.phone, p.grade, p.lang, platformLabel(p.platform), p.attempts, p.practice, p.best_scaled, fmtDateTime(p.last_attempt_at), fmtDateTime(p.created_at), p.consent_at ? 'ha' : "yo'q", p.is_pro ? 'ha' : '', p.is_tester ? 'ha' : '']),
      );
    }
    total += page.rows.length;
    if (page.rows.length < CHUNK) break;
  }

  await audit(admin.id, 'export.participants', 'profiles', undefined, { rows: total });
  return new Response(`﻿${lines.join('\r\n')}\r\n`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="ishtirokchilar-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
