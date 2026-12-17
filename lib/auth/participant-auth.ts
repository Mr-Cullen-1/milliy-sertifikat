import 'server-only';
import { randomBytes } from 'node:crypto';
import { createClient as createPlainClient } from '@supabase/supabase-js';
import { publicEnv } from '../env';
import { nameKey } from '../participant';
import { createAdminClient } from '../supabase/admin';
import type { Database } from '../supabase/database.types';
import { createClient } from '../supabase/server';

/**
 * Ishtirokchi: telefon raqam + parol (ixtiyoriy). Hisob jim mehmon hisob sifatida yaratiladi (lib/auth/guest.ts);
 * parol o'rnatilganda u "doimiy" hisobga aylanadi: email `p-<uuid>@participant.invalid` bo'ladi
 * (cleanup_guest_users faqat `@guest.invalid` ni tozalaydi) va app_metadata.participant_password = true.
 * Hisobni topish kaliti: profiles.phone (+998XXXXXXXXX); bir telefonda bir nechta ism bo'lishi mumkin (aka-uka, opa-singil).
 */

const PASSWORD_FLAG = 'participant_password';

interface Account {
  id: string;
  name: string;
  email: string;
  hasPassword: boolean;
}

/** Shu telefondagi talaba hisoblar (test hisoblar chiqarib tashlanadi). */
async function accountsByPhone(phone: string): Promise<Account[]> {
  const admin = createAdminClient();
  const { data: rows } = await admin.from('profiles').select('id, name').eq('phone', phone).eq('role', 'student');
  const out: Account[] = [];
  for (const r of rows ?? []) {
    const { data } = await admin.auth.admin.getUserById(r.id);
    const email = data.user?.email ?? '';
    if (!data.user || email.endsWith('@tester.invalid')) continue;
    out.push({
      id: r.id,
      name: r.name,
      email,
      hasPassword: data.user.app_metadata?.[PASSWORD_FLAG] === true,
    });
  }
  return out;
}

export type ExistingAccount = 'none' | 'login' | 'claim';

/** Shu telefon va ism bilan hisob bormi: parol o'rnatilgan ('login') yoki yo'q ('claim'). */
export async function existingAccount(phone: string, fullName: string): Promise<ExistingAccount> {
  const key = nameKey(fullName);
  const same = (await accountsByPhone(phone)).filter((a) => nameKey(a.name) === key);
  if (same.length === 0) return 'none';
  return same.some((a) => a.hasPassword) ? 'login' : 'claim';
}

/** Parolni o'rnatadi (yoki almashtiradi) va hisobni doimiyga aylantiradi. */
export async function setParticipantPassword(userId: string, password: string): Promise<boolean> {
  const { data: current } = await createAdminClient().auth.admin.getUserById(userId);
  const meta = current.user?.app_metadata ?? {};
  const { error } = await createAdminClient().auth.admin.updateUserById(userId, {
    password,
    email: `p-${userId}@participant.invalid`,
    email_confirm: true,
    app_metadata: { ...meta, [PASSWORD_FLAG]: true },
  });
  if (error) console.error('setParticipantPassword:', error.message);
  return !error;
}

/** Sessiyasiz mijoz: parolni tekshirish uchun (cookie yozmaydi). */
async function passwordMatches(email: string, password: string): Promise<boolean> {
  const plain = createPlainClient<Database>(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await plain.auth.signInWithPassword({
    email,
    password,
  });
  if (error || !data.session) return false;
  return true;
}

export type LoginResult = { ok: true } | { ok: false; reason: 'invalid' | 'ambiguous' };

/**
 * Telefon + parol bilan kirish. Bir telefonda bir nechta parolli hisob bo'lib, parol bir nechtasiga mos kelsa,
 * 'ambiguous' qaytadi (ism so'raladi). Muvaffaqiyatda brauzerga sessiya beriladi.
 */
export async function loginWithPassword(phone: string, password: string, fullName?: string): Promise<LoginResult> {
  let candidates = (await accountsByPhone(phone)).filter((a) => a.hasPassword);
  if (fullName) {
    const key = nameKey(fullName);
    candidates = candidates.filter((a) => nameKey(a.name) === key);
  }
  const matched: Account[] = [];
  for (const c of candidates) if (await passwordMatches(c.email, password)) matched.push(c);
  if (matched.length === 0) return { ok: false, reason: 'invalid' };
  if (matched.length > 1) return { ok: false, reason: 'ambiguous' };

  const { error } = await (await createClient()).auth.signInWithPassword({ email: matched[0].email, password });
  if (error) {
    console.error('loginWithPassword:', error.message);
    return { ok: false, reason: 'invalid' };
  }
  return { ok: true };
}

export type ClaimResult = { ok: true } | { ok: false; reason: 'notfound' | 'failed' };

/**
 * Parolsiz hisobni egallash: telefon + to'liq ism mos kelsa parol o'rnatiladi va sessiya beriladi.
 * Parol allaqachon bor hisobga tegilmaydi. Bir nechta mos kelsa (takror hisoblar) urinishi eng ko'pi olinadi.
 */
export async function claimAccount(phone: string, fullName: string, password: string): Promise<ClaimResult> {
  const key = nameKey(fullName);
  const free = (await accountsByPhone(phone)).filter((a) => nameKey(a.name) === key && !a.hasPassword);
  if (free.length === 0) return { ok: false, reason: 'notfound' };

  const admin = createAdminClient();
  let target = free[0];
  if (free.length > 1) {
    let best = -1;
    for (const a of free) {
      const { count } = await admin.from('attempts').select('*', { count: 'exact', head: true }).eq('user_id', a.id);
      if ((count ?? 0) > best) {
        best = count ?? 0;
        target = a;
      }
    }
  }

  if (!(await setParticipantPassword(target.id, password))) return { ok: false, reason: 'failed' };
  const { error } = await (
    await createClient()
  ).auth.signInWithPassword({
    email: `p-${target.id}@participant.invalid`,
    password,
  });
  if (error) {
    console.error('claimAccount (signIn):', error.message);
    return { ok: false, reason: 'failed' };
  }
  return { ok: true };
}

export type ForgotResult = 'sent' | 'no-password' | 'failed';

/**
 * "Parolni unutdim": administratorga so'rov yoziladi. Hisob topilmasa ham so'rov yoziladi (administrator rad etadi),
 * shunda javob hisob bor-yo'qligini oshkor qilmaydi. Hisobda parol umuman yo'q bo'lsa 'no-password': o'zi parol o'rnatadi.
 */
export async function createPasswordRequest(phone: string, fullName: string): Promise<ForgotResult> {
  const key = nameKey(fullName);
  const same = (await accountsByPhone(phone)).filter((a) => nameKey(a.name) === key);
  if (same.length > 0 && !same.some((a) => a.hasPassword)) return 'no-password';

  const target = same.find((a) => a.hasPassword);
  const { error } = await createAdminClient()
    .from('password_requests')
    .insert({ user_id: target?.id ?? null, phone, full_name: fullName });
  // 23505: shu odam uchun ochiq so'rov allaqachon bor (takror bosilgan): muvaffaqiyat deb hisoblanadi
  if (error && error.code !== '23505') {
    console.error('createPasswordRequest:', error.message);
    return 'failed';
  }
  return 'sent';
}

/**
 * Administrator ruxsat berganda: eski parol bekor qilinadi (tasodifiy parol qo'yiladi) va hisob "parolsiz" holatga qaytadi,
 * o'quvchi "Parol o'rnatish" orqali (telefon + ism) yangi parol qo'yadi. Tasodifiy parol hech kimga ma'lum emas.
 */
export async function releasePassword(userId: string): Promise<boolean> {
  const admin = createAdminClient();
  const { data: current } = await admin.auth.admin.getUserById(userId);
  if (!current.user) return false;
  const { error } = await admin.auth.admin.updateUserById(userId, {
    password: randomBytes(32).toString('base64url'),
    app_metadata: { ...(current.user.app_metadata ?? {}), [PASSWORD_FLAG]: false },
  });
  if (error) console.error('releasePassword:', error.message);
  return !error;
}
