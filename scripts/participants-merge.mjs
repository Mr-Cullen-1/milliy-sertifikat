// Takror ishtirokchilarni birlashtiradi: pnpm participants:merge [--apply] [--log fayl.json]
// Qoida: bir xil telefon VA bir xil ism (so'zlar tartibi va harf katta-kichikligi ahamiyatsiz) = bitta odam.
// Ismlari turlicha bo'lgan profillar (oila, bir telefon) tegilmaydi. Test akkauntlar va xodimlar chiqarib tashlanadi.
// Birlashtirish: urinishlar, mashqlar, saqlangan savollar va xabarlar asosiy profilga o'tadi, so'ng ortiqcha hisob o'chadi.
// --apply bo'lmasa hech narsa yozilmaydi (faqat reja ko'rsatiladi). --log: ko'chirilgan qatorlar ro'yxati (qaytarish uchun).
import { createClient } from '@supabase/supabase-js';
import { writeFileSync } from 'node:fs';

const apply = process.argv.includes('--apply');
const logFile = process.argv.includes('--log') ? process.argv[process.argv.indexOf('--log') + 1] : null;
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) throw new Error('NEXT_PUBLIC_SUPABASE_URL yoki SUPABASE_SECRET_KEY topilmadi');
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const all = async (table, cols) => {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select(cols).range(from, from + 999);
    if (error) throw new Error(`${table}: ${error.message}`);
    out.push(...data);
    if (data.length < 1000) break;
  }
  return out;
};

const emails = new Map();
for (let page = 1; ; page++) {
  const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
  if (error) throw new Error(error.message);
  for (const u of data.users) emails.set(u.id, u.email ?? '');
  if (data.users.length < 1000) break;
}

const nameKey = (s) =>
  (s ?? '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’ʻʼ`‘]/g, "'")
    .split(/\s+/)
    .filter(Boolean)
    .sort()
    .join(' ');
const phoneNorm = (p) => {
  let d = (p ?? '').replace(/\D/g, '');
  if (d.length === 9) d = `998${d}`;
  return d.length === 12 ? `+${d}` : null;
};
const mask = (p) => `${p.slice(0, 4)}***${p.slice(-2)}`;

const profiles = (await all('profiles', 'id, name, phone, grade, lang, platform, role, created_at, consent_at, is_pro')).filter(
  (p) => p.role === 'student' && !(emails.get(p.id) ?? '').endsWith('@tester.invalid'),
);
const attempts = await all('attempts', 'id, user_id, status');
const practice = await all('practice_sessions', 'id, user_id');
const saved = await all('saved_questions', 'user_id, question_id');
const reports = await all('question_reports', 'id, user_id, question_id, reason, status');

const stat = (id) => ({
  sub: attempts.filter((a) => a.user_id === id && a.status === 'submitted').length,
  att: attempts.filter((a) => a.user_id === id).length,
  pr: practice.filter((x) => x.user_id === id).length,
  sv: saved.filter((x) => x.user_id === id).length,
});

const groups = new Map();
for (const p of profiles) {
  const pn = phoneNorm(p.phone);
  if (!pn || !p.name.trim()) continue;
  const k = `${pn}|${nameKey(p.name)}`;
  groups.set(k, [...(groups.get(k) ?? []), { ...p, pn, ...stat(p.id) }]);
}
const dups = [...groups.values()].filter((g) => g.length > 1);
console.log(`${apply ? 'BAJARILADI' : 'REJA (dry-run, hech narsa yozilmaydi)'}: ${dups.length} guruh, ${dups.reduce((s, g) => s + g.length - 1, 0)} ta ortiqcha profil`);

const log = [];
let removed = 0;
let skipped = 0;
for (const g of dups) {
  // Asosiy: topshirilgan urinishi ko'p, so'ng urinish/mashq/saqlangan, so'ng eng eskisi
  const sorted = [...g].sort((a, b) => b.sub - a.sub || b.att - a.att || b.pr - a.pr || b.sv - a.sv || a.created_at.localeCompare(b.created_at));
  const keep = sorted[0];
  const rest = sorted.slice(1);
  const newest = [...g].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  console.log(`${mask(keep.pn)} ${keep.name}: asosiy ${keep.id.slice(0, 8)} (urinish ${keep.att}); qo'shiladi: ${rest.map((r) => `${r.id.slice(0, 8)}(${r.att})`).join(', ')}`);
  if (!apply) continue;

  const entry = { keep: keep.id, merged: [], moved: { attempts: [], practice: [], saved: [], reports: [] }, deletedReports: [], deletedSaved: [] };
  let ok = true;
  for (const dup of rest) {
    for (const a of attempts.filter((x) => x.user_id === dup.id)) {
      const { error } = await db.from('attempts').update({ user_id: keep.id }).eq('id', a.id);
      if (error && a.status === 'in_progress') {
        // Asosiy profilda shu imtihon bo'yicha tugallanmagan urinish bor. Javobsiz bo'sh urinishni o'chiramiz;
        // javobi bor urinishga tegmaymiz (guruh to'liq birlashmaydi, qo'lda hal qilinadi).
        const { count } = await db.from('answers').select('*', { count: 'exact', head: true }).eq('attempt_id', a.id);
        if ((count ?? 0) === 0) {
          const del = await db.from('attempts').delete().eq('id', a.id);
          if (del.error) { console.error(`  urinish ${a.id}: ${del.error.message}`); ok = false; } else entry.deletedAttempts = [...(entry.deletedAttempts ?? []), { id: a.id, from: dup.id }];
        } else { console.error(`  urinish ${a.id}: ${count} ta javobi bor, ko'chirib bo'lmadi (asosiy profilda ham tugallanmagan urinish bor)`); ok = false; }
      } else if (error) { console.error(`  urinish ${a.id}: ${error.message}`); ok = false; } else entry.moved.attempts.push({ id: a.id, from: dup.id });
    }
    for (const s of practice.filter((x) => x.user_id === dup.id)) {
      const { error } = await db.from('practice_sessions').update({ user_id: keep.id }).eq('id', s.id);
      if (error) { console.error(`  mashq ${s.id}: ${error.message}`); ok = false; } else entry.moved.practice.push({ id: s.id, from: dup.id });
    }
    for (const s of saved.filter((x) => x.user_id === dup.id)) {
      const exists = saved.some((x) => x.user_id === keep.id && x.question_id === s.question_id);
      const { error } = exists
        ? await db.from('saved_questions').delete().eq('user_id', dup.id).eq('question_id', s.question_id)
        : await db.from('saved_questions').update({ user_id: keep.id }).eq('user_id', dup.id).eq('question_id', s.question_id);
      if (error) { console.error(`  saqlangan ${s.question_id}: ${error.message}`); ok = false; }
      else (exists ? entry.deletedSaved : entry.moved.saved).push({ question_id: s.question_id, from: dup.id });
    }
    for (const r of reports.filter((x) => x.user_id === dup.id)) {
      const { error } = await db.from('question_reports').update({ user_id: keep.id }).eq('id', r.id);
      if (error) {
        // bir xil ochiq xabar allaqachon bor: takrorini o'chiramiz
        const del = await db.from('question_reports').delete().eq('id', r.id);
        if (del.error) { console.error(`  xabar ${r.id}: ${del.error.message}`); ok = false; } else entry.deletedReports.push({ id: r.id, from: dup.id });
      } else entry.moved.reports.push({ id: r.id, from: dup.id });
    }
    if (!ok) continue;
    // Hech narsa qolmaganini tekshirib, so'ng hisobni o'chiramiz
    const left = await Promise.all(['attempts', 'practice_sessions', 'saved_questions', 'question_reports'].map((t) => db.from(t).select('*', { count: 'exact', head: true }).eq('user_id', dup.id)));
    if (left.some((l) => (l.count ?? 0) > 0)) { console.error(`  ${dup.id.slice(0, 8)}: bog'liq qatorlar qoldi, o'chirilmadi`); ok = false; continue; }
    const del = await db.auth.admin.deleteUser(dup.id);
    if (del.error) { console.error(`  ${dup.id.slice(0, 8)}: ${del.error.message}`); ok = false; continue; }
    entry.merged.push({ id: dup.id, name: dup.name, grade: dup.grade, created_at: dup.created_at });
    removed++;
  }
  if (!ok) skipped++;
  // Asosiy profil: eng yangi ma'lumot (ism yozilishi, sinf, til), Pro bo'lsa saqlanadi
  const patch = { name: newest.name, grade: newest.grade, lang: newest.lang ?? keep.lang, platform: newest.platform ?? keep.platform, is_pro: g.some((x) => x.is_pro) };
  const up = await db.from('profiles').update(patch).eq('id', keep.id);
  if (up.error) console.error(`  profil yangilanmadi: ${up.error.message}`);
  await db.from('audit_log').insert({ actor: null, action: 'participant.merge', entity: 'profile', entity_id: keep.id, details: { merged: entry.merged.length, attempts: entry.moved.attempts.length } });
  log.push(entry);
}
if (apply) console.log(`Tayyor: ${removed} ta takror hisob o'chirildi; to'liq bajarilmagan guruh: ${skipped}`);
if (apply && logFile) writeFileSync(logFile, JSON.stringify(log, null, 2));
