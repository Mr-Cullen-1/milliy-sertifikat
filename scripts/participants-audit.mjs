// Ishtirokchilarni tekshirish (faqat o'qiydi, hech narsa yozmaydi): pnpm participants:audit
// Telefon bo'yicha takrorlar, bir telefonda turli ismlar va auth email turlari hisoboti. Telefonlar maskalanadi.
import { createClient } from '@supabase/supabase-js';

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

const profiles = await all('profiles', 'id, name, phone, grade, role, created_at, consent_at, is_pro');
const attempts = await all('attempts', 'user_id, status');
const practice = await all('practice_sessions', 'user_id');
const saved = await all('saved_questions', 'user_id');
const reports = await all('question_reports', 'user_id');

const emails = new Map();
for (let page = 1; ; page++) {
  const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
  if (error) throw new Error(error.message);
  for (const u of data.users) emails.set(u.id, u.email ?? '');
  if (data.users.length < 1000) break;
}

const count = (rows, id, f = () => true) => rows.filter((r) => r.user_id === id && f(r)).length;
const kind = (id) => {
  const e = emails.get(id) ?? '';
  return e.endsWith('@guest.invalid') ? 'guest' : e.endsWith('@tester.invalid') ? 'tester' : e ? 'email' : 'no-auth';
};
const mask = (p) => (p ? `${p.slice(0, 4)}***${p.slice(-2)}` : '—');
const norm = (s) => (s ?? '').normalize('NFC').toLowerCase().replace(/[’ʻʼ`‘]/g, "'").replace(/\s+/g, ' ').trim();
const phoneNorm = (p) => {
  let d = (p ?? '').replace(/\D/g, '');
  if (d.length === 9) d = `998${d}`;
  return d.length === 12 ? `+${d}` : null;
};

const students = profiles.filter((p) => p.role === 'student');
const rows = students.map((p) => ({ ...p, kind: kind(p.id), pn: phoneNorm(p.phone), att: count(attempts, p.id), sub: count(attempts, p.id, (a) => a.status === 'submitted'), pr: count(practice, p.id), sv: count(saved, p.id), rp: count(reports, p.id) }));

const byKind = {};
for (const r of rows) byKind[r.kind] = (byKind[r.kind] ?? 0) + 1;
console.log(`Jami profil: ${profiles.length}; talaba: ${students.length}; turlari:`, byKind);
console.log(`Telefonsiz/to'liq emas: ${rows.filter((r) => !r.pn).length}; roziliksiz: ${rows.filter((r) => !r.consent_at).length}`);
console.log(`Urinishi bor profil: ${rows.filter((r) => r.att > 0).length}; mashqi bor: ${rows.filter((r) => r.pr > 0).length}`);

const groups = new Map();
for (const r of rows.filter((x) => x.pn && x.kind !== 'tester')) groups.set(r.pn, [...(groups.get(r.pn) ?? []), r]);
const dup = [...groups.entries()].filter(([, g]) => g.length > 1);
let sameName = 0, diffName = 0;
console.log(`\nTelefon bo'yicha takrorlangan guruhlar: ${dup.length} (ortiqcha profil: ${dup.reduce((s, [, g]) => s + g.length - 1, 0)})`);
for (const [pn, g] of dup.sort((a, b) => b[1].length - a[1].length)) {
  const names = new Set(g.map((x) => norm(x.name)));
  if (names.size === 1) sameName++; else diffName++;
  if (process.argv.includes('--verbose')) console.log(`${mask(pn)} | ${names.size === 1 ? 'bir xil ism' : 'TURLI ISM'} | ` + g.map((x) => `${x.kind}:${process.argv.includes('--names') ? x.name : x.name.split(' ')[0]}[grade ${x.grade ?? '?'}, urinish ${x.att}/${x.sub}, mashq ${x.pr}, ${x.created_at.slice(0, 10)}]`).join(' ; '));
}
console.log(`  shundan bir xil ismli: ${sameName}; turli ismli (oila/ulashilgan telefon bo'lishi mumkin): ${diffName}`);

// Ism bo'yicha (telefon turlicha yozilgan) ehtimoliy takrorlar
const byName = new Map();
for (const r of rows.filter((x) => x.kind !== 'tester' && x.name)) byName.set(norm(r.name), [...(byName.get(norm(r.name)) ?? []), r]);
const nameDup = [...byName.values()].filter((g) => g.length > 1 && new Set(g.map((x) => x.pn)).size > 1);
console.log(`\nBir xil ism, lekin turli telefon: ${nameDup.length} guruh (avtomatik birlashtirilmaydi)`);
