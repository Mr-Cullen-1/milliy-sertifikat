'use server';

import { redirect } from 'next/navigation';
import { createGuestSession } from '@/lib/auth/guest';
import { claimAccount, createPasswordRequest, existingAccount, loginWithPassword, setParticipantPassword } from '@/lib/auth/participant-auth';
import { getI18n } from '@/lib/i18n/server';
import { isValidPassword, normalizeName, normalizePhone, participantSchema } from '@/lib/participant';
import { safeNext } from '@/lib/safe-next';
import { clientKey, rateLimit } from '@/lib/security/rate-limit';
import { createClient } from '@/lib/supabase/server';

type Field = 'fullName' | 'phone' | 'grade';
export type StartMode = 'register' | 'login' | 'claim' | 'forgot';

export interface StartState {
  fieldErrors?: Partial<Record<Field | 'consent' | 'password' | 'password2', string>>;
  message?: string;
  /** Muvaffaqiyat xabari (masalan, so'rov yuborildi) */
  notice?: string;
  /** Server shakl rejimini o'zgartirishni so'raydi (masalan, "bu raqam bilan avval kirilgan" -> login) */
  mode?: StartMode;
  /** Bir telefonda bir nechta hisob: kirishda ism ham so'raladi */
  needName?: boolean;
  values?: Record<Field, string> & { consent: boolean };
}

const text = (formData: FormData, name: string): string => {
  const v = formData.get(name);
  return typeof v === 'string' ? v : '';
};

const PHONE_RE = /^\+998\d{9}$/;

/** Bitta amal: forma `intent` maydoni bilan qaysi rejimda yuborilganini bildiradi. */
export async function submitStart(prev: StartState, formData: FormData): Promise<StartState> {
  const intent = text(formData, 'intent');
  if (intent === 'login') return loginParticipant(formData);
  if (intent === 'claim') return claimParticipant(formData);
  if (intent === 'forgot') return forgotPassword(formData);
  return registerParticipant(prev, formData);
}

async function registerParticipant(_prev: StartState, formData: FormData): Promise<StartState> {
  const { t, lang } = await getI18n();
  const password = text(formData, 'password');
  const values = {
    fullName: text(formData, 'fullName'),
    phone: text(formData, 'phone'),
    grade: text(formData, 'grade'),
    consent: formData.get('consent') === 'on',
  };

  const parsed = participantSchema.safeParse(values);
  const fieldErrors: NonNullable<StartState['fieldErrors']> = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as Field | 'consent' | undefined;
      if (field && !fieldErrors[field]) fieldErrors[field] = t(issue.message as Parameters<typeof t>[0]);
    }
  }
  // Parol ixtiyoriy; yozilgan bo'lsa yaroqli bo'lishi shart
  if (password !== '' && !isValidPassword(password)) fieldErrors.password = t('start.errors.password');
  else if (password !== '' && password !== text(formData, 'password2')) fieldErrors.password2 = t('start.errors.passwordMatch');
  if (!parsed.success || fieldErrors.password || fieldErrors.password2) return { fieldErrors, values };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  let userId = claims?.claims.sub;
  const ip = await clientKey();

  if (!userId) {
    // Yangi mehmon hisob yaratish: IP bo'yicha soatiga limit (sinfxonada bir IP dan ko'pchilik kirishi mumkin).
    if (!(await rateLimit(`register:${ip}`, 120, 3600))) return { message: t('start.tooMany'), values };
    // Shu telefon + ism bilan avval kirilgan bo'lsa yangi ishtirokchi yaratmaymiz: kirish yoki parol o'rnatishga yo'naltiramiz.
    const existing = await existingAccount(parsed.data.phone, parsed.data.fullName);
    if (existing === 'login') return { mode: 'login', message: t('start.existsLogin'), values };
    if (existing === 'claim') return { mode: 'claim', message: t('start.existsClaim'), values };
    userId = (await createGuestSession()) ?? undefined;
    if (!userId) return { message: t('start.failed'), values };
  } else if (!(await rateLimit(`profile:${userId}`, 30, 600))) {
    return { message: t('start.tooMany'), values };
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      name: parsed.data.fullName,
      phone: parsed.data.phone,
      grade: parsed.data.grade,
      consent_at: new Date().toISOString(),
      lang,
      platform: 'web',
    })
    .eq('id', userId)
    .select('id')
    .single();
  if (error) {
    console.error('profiles update:', error.message);
    return { message: t('start.failed'), values };
  }

  if (password !== '' && !(await setParticipantPassword(userId, password))) return { message: t('start.failed'), values };

  // Profilni tahrirlash: saqlagach bosh sahifaga qaytadi (bosh sahifa safeNext'da yo'q)
  if (text(formData, 'edit') === '1') redirect('/');
  redirect(safeNext(formData.get('next')));
}

async function loginParticipant(formData: FormData): Promise<StartState> {
  const { t } = await getI18n();
  const phone = normalizePhone(text(formData, 'phone'));
  const password = text(formData, 'password');
  const fullName = normalizeName(text(formData, 'fullName'));
  const values = {
    fullName,
    phone: text(formData, 'phone'),
    grade: '',
    consent: false,
  };
  const fieldErrors: NonNullable<StartState['fieldErrors']> = {};
  if (!PHONE_RE.test(phone)) fieldErrors.phone = t('start.errors.phone');
  if (password === '') fieldErrors.password = t('start.errors.password');
  if (Object.keys(fieldErrors).length > 0) return { mode: 'login', fieldErrors, values };

  // Parolni taxmin qilishdan himoya: IP va telefon bo'yicha alohida limit; baza ishlamasa rad etiladi.
  const ip = await clientKey();
  if (
    !(await rateLimit(`plogin:ip:${ip}`, 30, 600, { failClosed: true })) ||
    !(await rateLimit(`plogin:ph:${phone}`, 10, 600, { failClosed: true }))
  ) {
    return { mode: 'login', message: t('start.tooMany'), values };
  }

  const result = await loginWithPassword(phone, password, fullName || undefined);
  if (!result.ok) {
    if (result.reason === 'ambiguous')
      return {
        mode: 'login',
        needName: true,
        message: t('start.needName'),
        values,
      };
    return { mode: 'login', message: t('start.loginFailed'), values };
  }
  redirect(safeNext(formData.get('next')));
}

async function claimParticipant(formData: FormData): Promise<StartState> {
  const { t } = await getI18n();
  const parsed = participantSchema.pick({ fullName: true, phone: true }).safeParse({
    fullName: text(formData, 'fullName'),
    phone: text(formData, 'phone'),
  });
  const password = text(formData, 'password');
  const password2 = text(formData, 'password2');
  const values = {
    fullName: text(formData, 'fullName'),
    phone: text(formData, 'phone'),
    grade: '',
    consent: false,
  };
  const fieldErrors: NonNullable<StartState['fieldErrors']> = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as Field | undefined;
      if (field && !fieldErrors[field]) fieldErrors[field] = t(issue.message as Parameters<typeof t>[0]);
    }
  }
  if (!isValidPassword(password)) fieldErrors.password = t('start.errors.password');
  else if (password !== password2) fieldErrors.password2 = t('start.errors.passwordMatch');
  if (!parsed.success || Object.keys(fieldErrors).length > 0) return { mode: 'claim', fieldErrors, values };

  // Telefon + ism bilan parol o'rnatish: begona odam birinchi bo'lib egallab olmasligi uchun qattiq limit.
  const ip = await clientKey();
  if (
    !(await rateLimit(`pclaim:ip:${ip}`, 10, 3600, { failClosed: true })) ||
    !(await rateLimit(`pclaim:ph:${parsed.data.phone}`, 5, 3600, {
      failClosed: true,
    }))
  ) {
    return { mode: 'claim', message: t('start.tooMany'), values };
  }

  const result = await claimAccount(parsed.data.phone, parsed.data.fullName, password);
  if (!result.ok)
    return {
      mode: 'claim',
      message: t(result.reason === 'notfound' ? 'start.claimFailed' : 'start.failed'),
      values,
    };
  redirect(safeNext(formData.get('next')));
}

async function forgotPassword(formData: FormData): Promise<StartState> {
  const { t } = await getI18n();
  const parsed = participantSchema
    .pick({ fullName: true, phone: true })
    .safeParse({ fullName: text(formData, 'fullName'), phone: text(formData, 'phone') });
  const values = { fullName: text(formData, 'fullName'), phone: text(formData, 'phone'), grade: '', consent: false };
  if (!parsed.success) {
    const fieldErrors: NonNullable<StartState['fieldErrors']> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as Field | undefined;
      if (field && !fieldErrors[field]) fieldErrors[field] = t(issue.message as Parameters<typeof t>[0]);
    }
    return { mode: 'forgot', fieldErrors, values };
  }

  // So'rovlar administrator ro'yxatini to'ldirib yubormasligi uchun: IP bo'yicha soatiga 10, telefon bo'yicha soatiga 3
  const ip = await clientKey();
  if (
    !(await rateLimit(`pforgot:ip:${ip}`, 10, 3600, { failClosed: true })) ||
    !(await rateLimit(`pforgot:ph:${parsed.data.phone}`, 3, 3600, { failClosed: true }))
  ) {
    return { mode: 'forgot', message: t('start.tooMany'), values };
  }

  const result = await createPasswordRequest(parsed.data.phone, parsed.data.fullName);
  if (result === 'failed') return { mode: 'forgot', message: t('start.failed'), values };
  if (result === 'no-password') return { mode: 'claim', message: t('start.forgotNoPassword'), values };
  return { mode: 'forgot', notice: t('start.forgotSent'), values };
}
