'use server';

import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { GRADES } from '@/config/participant';
import { requireAdmin, superadminEmails } from '@/lib/auth/admin';
import { releasePassword } from '@/lib/auth/participant-auth';
import { examSortFromCode, validateImportText, type ImportProblem, type ImportSummary } from '@/lib/content/validate';
import { finalizeAttempt } from '@/lib/exam/finalize';
import { createSupabaseExamStore } from '@/lib/exam/supabase-store';
import { normalizeName, normalizePhone } from '@/lib/participant';
import { audit } from '@/lib/security/audit';
import { clientKey, rateLimit } from '@/lib/security/rate-limit';
import { createAdminClient } from '@/lib/supabase/admin';
import type { Json } from '@/lib/supabase/database.types';
import { createClient } from '@/lib/supabase/server';

// --- Kirish / chiqish ---

export interface LoginState {
  error?: string;
}

const GENERIC = "Email yoki parol noto'g'ri";

export async function adminLoginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get('email') ?? '')
    .trim()
    .toLowerCase();
  const password = String(formData.get('password') ?? '');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || password.length < 6 || password.length > 200) return { error: GENERIC };

  // Brute-force'dan himoya: IP va email bo'yicha; baza ishlamasa rad etiladi (failClosed).
  const emailKey = createHash('sha256').update(email).digest('hex').slice(0, 16);
  const [byIp, byEmail] = await Promise.all([
    rateLimit(`alogin:ip:${await clientKey()}`, 20, 900, { failClosed: true }),
    rateLimit(`alogin:em:${emailKey}`, 6, 900, { failClosed: true }),
  ]);
  if (!byIp || !byEmail) return { error: "Juda ko'p urinish. 15 daqiqadan keyin qayta urinib ko'ring." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: GENERIC };

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
  if (!profile || (profile.role !== 'admin' && profile.role !== 'editor')) {
    // Oddiy foydalanuvchi admin hududiga kira olmaydi; sababi oshkor qilinmaydi.
    await supabase.auth.signOut();
    return { error: GENERIC };
  }

  await audit(data.user.id, 'admin.login');
  redirect('/admin');
}

export async function adminLogoutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/admin/login');
}

// --- Umumiy ---

export interface ActionState {
  ok?: boolean;
  message?: string;
  /** Test akkauntiga bir martalik kirish havolasi */
  link?: string;
}

const uuid = z.uuid();

/** Admin ma'lumoti o'zgargach barcha admin sahifalari (va yon paneldagi nishon) yangilanadi. */
const refreshAdmin = () => revalidatePath('/admin', 'layout');

const fail = (message: string): ActionState => ({ ok: false, message });
const tooMany: ActionState = fail("Juda ko'p so'rov. Birozdan keyin qayta urinib ko'ring.");

const friendly = (m: string) => m.replace(/^exam_blueprint_invalid: /, "Nashr etib bo'lmaydi: ").replace(/^exam_not_draft$/, 'Mock qoralama emas');

// --- Mock holati ---

export async function setExamStatusAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin({ adminOnly: true });
  const id = String(formData.get('examId') ?? '');
  const to = String(formData.get('to') ?? '');
  if (!uuid.safeParse(id).success || !['publish', 'archive', 'unarchive'].includes(to)) return fail("Noto'g'ri so'rov");

  const db = createAdminClient();
  if (to === 'publish') {
    const { error } = await db.rpc('publish_exam', { p_exam_id: id });
    if (error) return fail(friendly(error.message));
  } else {
    const [from, status] = to === 'archive' ? (['published', 'archived'] as const) : (['archived', 'published'] as const);
    const { data, error } = await db.from('exams').update({ status }).eq('id', id).eq('status', from).select('id');
    if (error) return fail(error.message);
    if (!data?.length) return fail('Mock holati mos kelmadi (sahifani yangilang)');
  }

  await audit(actor.id, `exam.${to}`, 'exam', id);
  refreshAdmin();
  return { ok: true, message: to === 'publish' ? 'Nashr etildi' : to === 'archive' ? 'Arxivlandi' : 'Qayta ochildi' };
}

// --- Savol holati va xabarlar ---

type QStatus = 'draft' | 'review' | 'published' | 'archived';
const Q_TRANSITIONS: Record<QStatus, QStatus[]> = {
  draft: ['review', 'archived'],
  review: ['draft', 'archived'],
  published: ['archived'],
  archived: ['published'],
};

/**
 * Savol holatini o'zgartiradi (hamma xodim: metodist, admin, superadmin): qoralama ↔ ko'rib chiqilmoqda, arxivlash, tiklash.
 * Ochiq (nashr etilgan) variantda ishlatilgan savolni arxivlab bo'lmaydi: avval variant arxivlanadi.
 */
export async function setQuestionStatusAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin();
  const id = String(formData.get('questionId') ?? '');
  const to = String(formData.get('to') ?? '') as QStatus;
  if (!uuid.safeParse(id).success || !(to in Q_TRANSITIONS)) return fail("Noto'g'ri so'rov");

  const db = createAdminClient();
  const { data: q, error } = await db.from('questions').select('id, status, pool').eq('id', id).maybeSingle();
  if (error) return fail(error.message);
  if (!q) return fail('Savol topilmadi');
  if (!Q_TRANSITIONS[q.status].includes(to)) return fail("Bu holatdan o'tib bo'lmaydi (sahifani yangilang)");

  if (to === 'archived') {
    const { data: used } = await db.from('exam_items').select('exams(code, title, status)').eq('question_id', id);
    const open = (used ?? []).flatMap((u) => (Array.isArray(u.exams) ? u.exams : u.exams ? [u.exams] : [])).filter((e) => e.status === 'published');
    if (open.length > 0) return fail(`Savol ochiq variantda ishlatilgan (${open.map((e) => e.code ?? e.title).join(', ')}). Avval variantni arxivlang.`);
  }
  if (to === 'published') {
    const { data: key } = await db.from('question_keys').select('question_id').eq('question_id', id).maybeSingle();
    if (!key) return fail("Savolning kaliti yo'q: tiklab bo'lmaydi");
  }

  const { data, error: upErr } = await db.from('questions').update({ status: to }).eq('id', id).eq('status', q.status).select('id');
  if (upErr) return fail(upErr.message);
  if (!data?.length) return fail('Savol holati mos kelmadi (sahifani yangilang)');

  await audit(actor.id, 'question.status', 'question', id, { from: q.status, to });
  refreshAdmin();
  return { ok: true, message: { review: "Ko'rib chiqishga yuborildi", draft: 'Qoralamaga qaytarildi', archived: 'Arxivlandi', published: 'Tiklandi' }[to] };
}

/** Savol bo'yicha ochiq xabarlarni hal qilingan yoki rad etilgan deb belgilaydi (hammasini birga). */
export async function resolveReportsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin();
  const id = String(formData.get('questionId') ?? '');
  const to = String(formData.get('to') ?? '');
  const rawNote = String(formData.get('note') ?? '').trim().slice(0, 500);
  // Tuzatilgan nusxa (yangi variant/savol kodi): qaror izohiga bog'lanadi, keyin «Qarorlar tarixi» da ko'rinadi
  const fix = String(formData.get('fix') ?? '').trim().slice(0, 60);
  const note = fix ? `${rawNote} [Tuzatilgan nusxa: ${fix}]`.trim() : rawNote;
  if (!uuid.safeParse(id).success || (to !== 'resolved' && to !== 'rejected')) return fail("Noto'g'ri so'rov");
  if (to === 'resolved' && rawNote.length < 3) return fail('Nima qilinganini qisqa yozing (kamida 3 belgi): masalan, "variant arxivlandi, yangi kod bilan yuklandi"');

  const { data, error } = await createAdminClient()
    .from('question_reports')
    .update({ status: to, resolution_note: note || null, resolved_by: actor.id, resolved_at: new Date().toISOString() })
    .eq('question_id', id)
    .eq('status', 'open')
    .select('id');
  if (error) return fail(error.message);
  if (!data?.length) return fail("Ochiq xabar qolmadi (sahifani yangilang)");

  await audit(actor.id, to === 'resolved' ? 'report.resolve' : 'report.reject', 'question', id, { count: data.length, ...(fix ? { fix } : {}) });
  refreshAdmin();
  return { ok: true, message: to === 'resolved' ? `${data.length} ta xabar hal qilindi` : `${data.length} ta xabar rad etildi` };
}

// --- JSON import ---

export interface ImportState {
  intent?: 'validate' | 'commit';
  ok?: boolean;
  message?: string;
  problems?: ImportProblem[];
  truncated?: boolean;
  summary?: ImportSummary;
  examId?: string | null;
  /** tekshiruvda: bazada allaqachon bor savollar (external_id bo'yicha) va yangilari */
  existing?: number;
  fresh?: number;
  /** mock kodi allaqachon band bo'lsa */
  examCodeTaken?: boolean;
}

/** external_id bo'yicha bazada nechta savol bor (qayta yuklashda dublikat yaratilmaydi, o'tkazib yuboriladi). */
async function countExisting(ids: string[]): Promise<number> {
  if (ids.length === 0) return 0;
  const db = createAdminClient();
  let n = 0;
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await db.from('questions').select('external_id').in('external_id', ids.slice(i, i + 200));
    n += data?.length ?? 0;
  }
  return n;
}

async function readText(formData: FormData): Promise<{ text: string; from: 'file' | 'text' }> {
  const file = formData.get('file');
  if (file instanceof File && file.size > 0) return { text: await file.text(), from: 'file' };
  return { text: String(formData.get('text') ?? ''), from: 'text' };
}

export async function importAction(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const actor = await requireAdmin();
  const intent = formData.get('intent') === 'commit' ? 'commit' : 'validate';

  if (!(await rateLimit(`import:${actor.id}`, 30, 600))) return { intent, ok: false, message: "Juda ko'p so'rov. Birozdan keyin qayta urinib ko'ring." };

  const { text: raw, from } = await readText(formData);
  const text = raw.trim();
  if (!text) return { intent, ok: false, message: 'JSON fayl yoki matn kiriting' };

  const v = validateImportText(text);
  if (!v.ok) return { intent, ok: false, problems: v.problems, truncated: v.truncated, message: 'Fayl xatolari bor: hech narsa yuklanmadi' };

  const ids = v.file.questions.map((q) => q.external_id).filter((x): x is string => !!x);
  const existing = await countExisting(ids);
  const fresh = v.file.questions.length - existing;
  let examCodeTaken = false;
  if (v.file.exam?.code) {
    const { data } = await createAdminClient().from('exams').select('id').eq('code', v.file.exam.code).maybeSingle();
    examCodeTaken = !!data;
  }
  const source = from === 'file' && String(formData.get('text') ?? '').trim() ? ' (fayl va matn ikkalasi berilgan: fayl ishlatildi)' : '';

  if (intent === 'validate') {
    return {
      intent,
      ok: !examCodeTaken,
      summary: v.summary,
      existing,
      fresh,
      examCodeTaken,
      message: examCodeTaken
        ? `Mock kodi "${v.file.exam?.code}" band: boshqa kod bering (yoki eski variantni arxivlab, yangi kod bilan yuklang).`
        : `Tekshiruvdan o'tdi: ${fresh} ta yangi savol${existing ? `, ${existing} tasi bazada bor (o'tkazib yuboriladi)` : ''}${source}. "Tekshirib yuklash" bilan bazaga yozing.`,
    };
  }
  if (examCodeTaken) return { intent, ok: false, summary: v.summary, existing, fresh, examCodeTaken, message: `Mock kodi "${v.file.exam?.code}" band: hech narsa saqlanmadi.` };

  const exam = v.file.exam
    ? { title: v.file.exam.title, code: v.file.exam.code ?? null, is_free: v.file.exam.is_free ?? false, sort: examSortFromCode(v.file.exam.code), format: 'math-v1' }
    : undefined;
  const { data, error } = await createAdminClient().rpc('import_questions', {
    p_questions: v.file.questions as unknown as Json,
    p_exam: exam as unknown as Json | undefined,
  });
  if (error) {
    const dup = /duplicate key/.test(error.message) ? ' (exam kodi yoki savol takrorlangan)' : '';
    return { intent, ok: false, summary: v.summary, message: `Bazaga yozib bo'lmadi: ${error.message}${dup}. Hech narsa saqlanmadi.` };
  }

  const r = z.object({ created: z.number(), existing: z.number(), exam_id: z.string().nullable() }).parse(data);
  await audit(actor.id, 'import.commit', 'questions', r.exam_id ?? undefined, { created: r.created, existing: r.existing, exam: v.file.exam?.title ?? null });
  refreshAdmin();
  return {
    intent,
    ok: true,
    summary: v.summary,
    examId: r.exam_id,
    existing: r.existing,
    fresh: r.created,
    message: `Yuklandi: ${r.created} ta yangi savol, ${r.existing} ta oldindan mavjud${r.exam_id ? '; mock qoralama sifatida yaratildi' : ''}.`,
  };
}

// --- Ishtirokchilar: Pro huquqi va test akkaunti (faqat admin) ---

/** Test akkauntlar shu domen bilan yaratiladi (cleanup_guest_users ularni tozalamaydi; faqat shularga kirish havolasi beriladi). */
const TESTER_DOMAIN = '@tester.invalid';

/** Test akkaunt uchun bir martalik kirish havolasi (/enter): havola ochilgan brauzerga ishtirokchi sessiyasi beriladi. */
async function testerLink(userId: string): Promise<string | null> {
  const db = createAdminClient();
  const user = await db.auth.admin.getUserById(userId);
  const email = user.data.user?.email;
  if (!email?.endsWith(TESTER_DOMAIN)) return null;
  const { data, error } = await db.auth.admin.generateLink({ type: 'magiclink', email });
  const token = data?.properties?.hashed_token;
  if (error || !token) return null;
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host');
  if (!host) return null;
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}/enter?t=${encodeURIComponent(token)}`;
}

export async function setParticipantProAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin({ adminOnly: true });
  const id = String(formData.get('userId') ?? '');
  const pro = formData.get('pro') === 'true';
  if (!uuid.safeParse(id).success) return fail("Noto'g'ri so'rov");

  const { data, error } = await createAdminClient().from('profiles').update({ is_pro: pro }).eq('id', id).eq('role', 'student').select('id');
  if (error) return fail(error.message);
  if (!data?.length) return fail('Ishtirokchi topilmadi');

  await audit(actor.id, pro ? 'participant.pro_on' : 'participant.pro_off', 'profile', id);
  refreshAdmin();
  return { ok: true, message: pro ? 'Pro berildi' : 'Pro olib tashlandi' };
}

export async function createTesterAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin({ superOnly: true });
  const name = z
    .string()
    .trim()
    .min(2)
    .max(60)
    .safeParse(String(formData.get('name') ?? '') || "Test o'quvchi");
  if (!name.success) return fail("Ism 2–60 belgi bo'lsin");
  if (!(await rateLimit(`tester:${actor.id}`, 20, 600))) return tooMany;

  const db = createAdminClient();
  const created = await db.auth.admin.createUser({
    email: `t-${randomUUID()}${TESTER_DOMAIN}`,
    password: randomBytes(32).toString('base64url'),
    email_confirm: true,
    user_metadata: { tester: true },
  });
  if (created.error || !created.data.user) return fail(`Akkaunt yaratib bo'lmadi: ${created.error?.message ?? "noma'lum xato"}`);
  const id = created.data.user.id;

  // Profil handle_new_user triggeri bilan yaratiladi; test akkaunt imtihon boshlay olishi uchun to'ldiriladi.
  const { error } = await db
    .from('profiles')
    .update({ name: name.data, phone: '+998000000000', grade: '11', lang: 'uz', consent_at: new Date().toISOString(), is_pro: true })
    .eq('id', id);
  if (error) {
    await db.auth.admin.deleteUser(id);
    return fail(`Profilni yozib bo'lmadi: ${error.message}`);
  }

  await audit(actor.id, 'participant.tester_create', 'profile', id);
  refreshAdmin();
  const link = await testerLink(id);
  return { ok: true, message: 'Test akkaunt yaratildi (Pro bilan). Quyidagi havolani brauzerda oching.', link: link ?? undefined };
}

export async function testerLinkAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin({ superOnly: true });
  const id = String(formData.get('userId') ?? '');
  if (!uuid.safeParse(id).success) return fail("Noto'g'ri so'rov");
  if (!(await rateLimit(`tester:${actor.id}`, 20, 600))) return tooMany;

  const link = await testerLink(id);
  if (!link) return fail("Havola yaratib bo'lmadi (faqat test akkauntlar uchun)");
  await audit(actor.id, 'participant.tester_link', 'profile', id);
  return { ok: true, message: 'Bir martalik havola (taxminan 1 soat amal qiladi).', link };
}

const participantEditSchema = z.object({
  userId: z.uuid(),
  name: z.string().transform(normalizeName).pipe(z.string().min(2, 'Ism-familiya kamida 2 belgi').max(100, 'Ism-familiya 100 belgidan oshmasin')),
  phone: z
    .string()
    .transform(normalizePhone)
    .pipe(z.string().regex(/^\+998\d{9}$/, "Telefon +998XXXXXXXXX ko'rinishida bo'lsin")),
  grade: z.string().refine((g) => GRADES.some((x) => x.value === g), "Sinf ro'yxatda yo'q"),
});

/** Ishtirokchi ma'lumotini tuzatadi (xato kiritilgan ism, telefon, sinf). Faqat admin; audit'ga faqat o'zgargan maydon nomlari yoziladi. */
export async function updateParticipantAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin({ adminOnly: true });
  const parsed = participantEditSchema.safeParse({ userId: formData.get('userId'), name: formData.get('name'), phone: formData.get('phone'), grade: formData.get('grade') });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Ma'lumot noto'g'ri");
  const { userId, name, phone, grade } = parsed.data;

  const db = createAdminClient();
  const { data: before } = await db.from('profiles').select('name, phone, grade').eq('id', userId).eq('role', 'student').maybeSingle();
  if (!before) return fail('Ishtirokchi topilmadi');
  const changed = (['name', 'phone', 'grade'] as const).filter((k) => before[k] !== { name, phone, grade }[k]);
  if (changed.length === 0) return { ok: true, message: "O'zgarish yo'q" };

  const { error } = await db.from('profiles').update({ name, phone, grade }).eq('id', userId).eq('role', 'student');
  if (error) return fail(error.message);
  await audit(actor.id, 'participant.update', 'profile', userId, { fields: changed });
  refreshAdmin();
  return { ok: true, message: "Ma'lumot saqlandi" };
}

/** Ishtirokchini va uning barcha ma'lumotini (urinishlar, mashqlar, xabarlar) o'chiradi. Qaytarib bo'lmaydi. Faqat admin. */
export async function deleteParticipantAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin({ adminOnly: true });
  const id = String(formData.get('userId') ?? '');
  if (!uuid.safeParse(id).success) return fail("Noto'g'ri so'rov");
  if (String(formData.get('confirm') ?? '').trim().toLowerCase() !== "o'chirish") return fail('Tasdiqlash so‘zi noto‘g‘ri');

  const db = createAdminClient();
  const { data: p } = await db.from('profiles').select('id').eq('id', id).eq('role', 'student').maybeSingle();
  if (!p) return fail('Ishtirokchi topilmadi');
  const { count } = await db.from('attempts').select('id', { count: 'exact', head: true }).eq('user_id', id);

  const { error } = await db.auth.admin.deleteUser(id);
  if (error) return fail(`O'chirib bo'lmadi: ${error.message}`);
  await audit(actor.id, 'participant.delete', 'profile', id, { attempts: count ?? 0 });
  refreshAdmin();
  return { ok: true, message: "Ishtirokchi o'chirildi" };
}

/** Qotib qolgan (muddati o'tgan, yopilmagan) urinishni majburan yakunlaydi va ballaydi. Faqat admin. */
export async function forceFinishAttemptAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin({ adminOnly: true });
  const id = String(formData.get('attemptId') ?? '');
  if (!uuid.safeParse(id).success) return fail("Noto'g'ri so'rov");
  if (!(await rateLimit(`finish:${actor.id}`, 60, 600))) return tooMany;

  const db = createAdminClient();
  const { data: a } = await db.from('attempts').select('id, status').eq('id', id).maybeSingle();
  if (!a) return fail('Urinish topilmadi');
  if (a.status === 'submitted') return fail('Urinish allaqachon topshirilgan');

  try {
    const out = await finalizeAttempt(createSupabaseExamStore(db), id, { onlyIfExpired: false });
    if (out.status !== 'submitted') return fail('Urinishni yopib bo‘lmadi');
  } catch (e) {
    return fail(`Ballashda xato: ${e instanceof Error ? e.message : String(e)}`);
  }
  await audit(actor.id, 'attempt.force_finish', 'attempt', id);
  refreshAdmin();
  return { ok: true, message: 'Urinish yakunlandi va ballandi' };
}

// --- Xodimlar (faqat admin) ---

const staffPassword = z
  .string()
  .min(10, 'Parol kamida 10 belgi bo‘lsin')
  .max(100, 'Parol 100 belgidan oshmasin')
  .refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), 'Parolda harf va raqam bo‘lsin');

async function staffTarget(id: string) {
  const db = createAdminClient();
  const { data } = await db.from('profiles').select('id, role, name').eq('id', id).in('role', ['admin', 'editor']).maybeSingle();
  const email = data ? ((await db.auth.admin.getUserById(id)).data.user?.email ?? '').toLowerCase() : '';
  return { db, target: data, isSuperadmin: !!email && superadminEmails().includes(email) };
}

async function adminCount(): Promise<number> {
  const { count } = await createAdminClient().from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'admin');
  return count ?? 0;
}

export async function createStaffAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin({ superOnly: true });
  const parsed = z
    .object({
      email: z.email("Email noto'g'ri").transform((e) => e.trim().toLowerCase()),
      name: z.string().transform(normalizeName).pipe(z.string().min(2, 'Ism kamida 2 belgi').max(80, 'Ism 80 belgidan oshmasin')),
      role: z.enum(['admin', 'editor']),
      password: staffPassword,
    })
    .safeParse({ email: formData.get('email'), name: formData.get('name'), role: formData.get('role'), password: formData.get('password') });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Ma'lumot noto'g'ri");
  if (!(await rateLimit(`staff:${actor.id}`, 20, 600))) return tooMany;

  const { email, name, role, password } = parsed.data;
  const db = createAdminClient();
  const created = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name } });
  if (created.error || !created.data.user) {
    return fail(/already|registered|exists/i.test(created.error?.message ?? '') ? 'Bu email allaqachon ro‘yxatdan o‘tgan' : `Yaratib bo'lmadi: ${created.error?.message ?? "noma'lum xato"}`);
  }
  const id = created.data.user.id;
  const { error } = await db.from('profiles').update({ role, name }).eq('id', id);
  if (error) {
    await db.auth.admin.deleteUser(id);
    return fail(`Rolni belgilab bo'lmadi: ${error.message}`);
  }
  await audit(actor.id, 'staff.create', 'profile', id, { role });
  refreshAdmin();
  return { ok: true, message: `${role === 'admin' ? 'Administrator' : 'Metodist'} qo'shildi: ${email}. Parolni xavfsiz kanal orqali bering.` };
}

export async function setStaffRoleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin({ superOnly: true });
  const id = String(formData.get('userId') ?? '');
  const role = String(formData.get('role') ?? '');
  if (!uuid.safeParse(id).success || (role !== 'admin' && role !== 'editor')) return fail("Noto'g'ri so'rov");
  if (id === actor.id) return fail("O'z rolingizni o'zgartirib bo'lmaydi");

  const { db, target, isSuperadmin } = await staffTarget(id);
  if (!target) return fail('Xodim topilmadi');
  if (isSuperadmin) return fail('Superadmin hisobini o‘zgartirib bo‘lmaydi');
  if (target.role === role) return { ok: true, message: "O'zgarish yo'q" };
  if (target.role === 'admin' && (await adminCount()) <= 1) return fail("Oxirgi adminni pasaytirib bo'lmaydi");

  const { error } = await db.from('profiles').update({ role }).eq('id', id);
  if (error) return fail(error.message);
  await audit(actor.id, 'staff.role', 'profile', id, { from: target.role, to: role });
  refreshAdmin();
  return { ok: true, message: role === 'admin' ? 'Administrator qilindi' : 'Metodist qilindi' };
}

export async function resetStaffPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin({ superOnly: true });
  const id = String(formData.get('userId') ?? '');
  const pw = staffPassword.safeParse(formData.get('password'));
  if (!uuid.safeParse(id).success) return fail("Noto'g'ri so'rov");
  if (!pw.success) return fail(pw.error.issues[0]?.message ?? "Parol noto'g'ri");
  if (!(await rateLimit(`staff:${actor.id}`, 20, 600))) return tooMany;

  const { db, target, isSuperadmin } = await staffTarget(id);
  if (!target) return fail('Xodim topilmadi');
  if (isSuperadmin && id !== actor.id) return fail('Superadmin parolini faqat o‘zi almashtira oladi (Hisob sozlamalari)');
  const { error } = await db.auth.admin.updateUserById(id, { password: pw.data });
  if (error) return fail(`Parolni almashtirib bo'lmadi: ${error.message}`);
  await audit(actor.id, 'staff.password', 'profile', id);
  return { ok: true, message: 'Yangi parol o‘rnatildi. Uni xavfsiz kanal orqali bering.' };
}

export async function removeStaffAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin({ superOnly: true });
  const id = String(formData.get('userId') ?? '');
  if (!uuid.safeParse(id).success) return fail("Noto'g'ri so'rov");
  if (id === actor.id) return fail("O'zingizni olib tashlab bo'lmaydi");

  const { db, target, isSuperadmin } = await staffTarget(id);
  if (!target) return fail('Xodim topilmadi');
  if (isSuperadmin) return fail('Superadmin hisobini olib tashlab bo‘lmaydi');
  if (target.role === 'admin' && (await adminCount()) <= 1) return fail("Oxirgi adminni olib tashlab bo'lmaydi");

  const { error } = await db.auth.admin.deleteUser(id);
  if (error) return fail(`Olib tashlab bo'lmadi: ${error.message}`);
  await audit(actor.id, 'staff.remove', 'profile', id, { role: target.role });
  refreshAdmin();
  return { ok: true, message: 'Xodim olib tashlandi' };
}

/** Joriy xodim o'z parolini almashtiradi (eski parol tekshiriladi). */
export async function changeOwnPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin();
  const current = String(formData.get('current') ?? '');
  const pw = staffPassword.safeParse(formData.get('password'));
  if (!pw.success) return fail(pw.error.issues[0]?.message ?? "Parol noto'g'ri");
  if (formData.get('password') !== formData.get('repeat')) return fail('Yangi parol ikki marta bir xil kiritilmadi');
  if (!(await rateLimit(`acct:${actor.id}`, 10, 900, { failClosed: true }))) return tooMany;

  const supabase = await createClient();
  const check = await supabase.auth.signInWithPassword({ email: actor.email, password: current });
  if (check.error) return fail("Joriy parol noto'g'ri");
  const { error } = await supabase.auth.updateUser({ password: pw.data });
  if (error) return fail(`Parolni almashtirib bo'lmadi: ${error.message}`);
  await audit(actor.id, 'account.password', 'profile', actor.id);
  return { ok: true, message: 'Parol almashtirildi' };
}

// --- Ishtirokchi parolini tiklash so'rovlari (administrator va superadmin) ---

/**
 * "Parolni unutdim" so'rovini tasdiqlaydi: eski parol bekor qilinadi va ishtirokchi "Parol o'rnatish" orqali
 * (telefon + ism) yangi parol qo'yadi. Tasdiqlashdan oldin telefon orqali ishtirokchining o'zi ekanini tekshiring.
 */
export async function approvePasswordRequestAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin({ adminOnly: true });
  const id = String(formData.get('requestId') ?? '');
  if (!uuid.safeParse(id).success) return fail("Noto'g'ri so'rov");
  if (!(await rateLimit(`pwreq:${actor.id}`, 60, 600))) return tooMany;

  const db = createAdminClient();
  const { data: req } = await db.from('password_requests').select('id, user_id, status').eq('id', id).maybeSingle();
  if (!req || req.status !== 'open') return fail("So'rov allaqachon hal qilingan (sahifani yangilang)");
  if (!req.user_id) return fail("Bu telefon va ism bilan hisob topilmadi: so'rovni rad eting");

  if (!(await releasePassword(req.user_id))) return fail("Parolni bekor qilib bo'lmadi");
  const { error } = await db
    .from('password_requests')
    .update({ status: 'done', handled_by: actor.id, handled_at: new Date().toISOString() })
    .eq('id', id)
    .eq('status', 'open');
  if (error) return fail(error.message);
  await audit(actor.id, 'participant.password_reset', 'profile', req.user_id);
  refreshAdmin();
  return { ok: true, message: "Tasdiqlandi. Ishtirokchiga «Parol o'rnatish» orqali yangi parol qo'yishini ayting." };
}

export async function rejectPasswordRequestAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin({ adminOnly: true });
  const id = String(formData.get('requestId') ?? '');
  if (!uuid.safeParse(id).success) return fail("Noto'g'ri so'rov");

  const { data, error } = await createAdminClient()
    .from('password_requests')
    .update({ status: 'rejected', handled_by: actor.id, handled_at: new Date().toISOString() })
    .eq('id', id)
    .eq('status', 'open')
    .select('id, user_id');
  if (error) return fail(error.message);
  if (!data?.length) return fail("So'rov allaqachon hal qilingan (sahifani yangilang)");
  await audit(actor.id, 'participant.password_reject', 'profile', data[0]!.user_id ?? undefined);
  refreshAdmin();
  return { ok: true, message: "So'rov rad etildi" };
}
