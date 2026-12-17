'use client';

import { useActionState, useRef, useState } from 'react';
import { changeOwnPasswordAction, createStaffAction, removeStaffAction, resetStaffPasswordAction, setStaffRoleAction, type ActionState } from '@/app/admin/actions';
import { ConfirmAction } from './confirm';
import { ICONS } from './icons';
import { CopyButton } from './copy-button';
import { useActionToast } from './toast';
import { btn, Field, fieldClass } from './ui';

const ALPHABET = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Kriptografik tasodifiy parol (harf va raqam bor, chalkash belgilarsiz). */
function generatePassword(length = 14): string {
  const buf = new Uint32Array(length);
  crypto.getRandomValues(buf);
  const chars = Array.from(buf, (n) => ALPHABET[n % ALPHABET.length]!);
  if (!/\d/.test(chars.join(''))) chars[0] = '7';
  if (!/[A-Za-z]/.test(chars.join(''))) chars[1] = 'k';
  return chars.join('');
}

/** Parol maydoni: ko'rsatish/yashirish, avtomatik yaratish va nusxalash. */
export function PasswordField({ name = 'password', label = 'Parol', autoFill = false }: { name?: string; label?: string; autoFill?: boolean }) {
  const [value, setValue] = useState(() => (autoFill ? generatePassword() : ''));
  const [show, setShow] = useState(autoFill);
  return (
    <div className="flex flex-col gap-1.5">
      <Field label={label}>
        <input name={name} type={show ? 'text' : 'password'} value={value} onChange={(e) => setValue(e.target.value)} required minLength={10} maxLength={100} autoComplete="new-password" className={`${fieldClass} font-mono normal-case`} />
      </Field>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" className={btn('secondary', 'sm')} onClick={() => { setValue(generatePassword()); setShow(true); }}>
          Parol yaratish
        </button>
        <button type="button" className={btn('ghost', 'sm')} onClick={() => setShow((s) => !s)}>
          {show ? 'Yashirish' : "Ko'rsatish"}
        </button>
        {value && <CopyButton value={value} label="Nusxalash" />}
      </div>
      <p className="text-[12px] font-medium text-muted">Kamida 10 belgi, harf va raqam bilan. Parol saqlanmaydi: yaratilgach uni xavfsiz kanal orqali bering.</p>
    </div>
  );
}

/** Yangi admin yoki muharrir qo'shish. */
export function CreateStaffForm({ stacked = false }: { stacked?: boolean }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(createStaffAction, {});
  const formRef = useRef<HTMLFormElement>(null);
  useActionToast(state);
  const [formKey, setFormKey] = useState(0);
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state.ok) setFormKey((k) => k + 1);
  }

  return (
    <form key={formKey} ref={formRef} action={action} className={stacked ? 'flex flex-col gap-4' : 'grid gap-4 md:grid-cols-2'}>
      <div className="flex flex-col gap-3">
        <Field label="Ism-familiya">
          <input name="name" required minLength={2} maxLength={80} className={`${fieldClass} normal-case`} />
        </Field>
        <Field label="Email">
          <input name="email" type="email" required autoComplete="off" className={`${fieldClass} normal-case`} />
        </Field>
        <Field label="Rol">
          <select name="role" defaultValue="editor" className={`${fieldClass} normal-case`}>
            <option value="editor">Muharrir: savollarni ko&apos;radi va yuklaydi</option>
            <option value="admin">Admin: nashr, ishtirokchilar, xodimlar, audit</option>
          </select>
        </Field>
      </div>
      <div className="flex flex-col gap-3">
        <PasswordField autoFill />
        <div>
          <button type="submit" disabled={pending} className={btn('primary')}>
            {pending ? 'Qo‘shilmoqda…' : "Xodim qo'shish"}
          </button>
        </div>
        {state.ok === false && state.message && (
          <p role="alert" className="text-[13px] font-semibold text-danger">
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}

/** Xodim qatori amallari: rolni almashtirish, parolni tiklash, olib tashlash. */
export function StaffRowActions({ id, role, isSelf }: { id: string; role: 'admin' | 'editor'; isSelf: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {!isSelf && (
        <ConfirmAction
          action={setStaffRoleAction}
          fields={{ userId: id, role: role === 'admin' ? 'editor' : 'admin' }}
          label={role === 'admin' ? 'Muharrir qilish' : 'Admin qilish'}
          title={role === 'admin' ? 'Adminni muharrirga tushirasizmi?' : 'Muharrirni admin qilasizmi?'}
          description={role === 'admin' ? 'Nashr, ishtirokchilar, xodimlar va audit huquqlari olinadi.' : 'Admin hamma narsani qila oladi: nashr, ishtirokchilar, xodimlar, audit.'}
          confirmLabel="Tasdiqlash"
        />
      )}
      <ConfirmAction action={resetStaffPasswordAction} fields={{ userId: id }} label="Parolni tiklash" title="Yangi parol o'rnatasizmi?" description="Eski parol ishlamay qoladi. Yangi parolni xavfsiz kanal orqali bering." confirmLabel="O'rnatish">
        <PasswordField autoFill />
      </ConfirmAction>
      {!isSelf && (
        <ConfirmAction
          action={removeStaffAction}
          fields={{ userId: id }}
          label="Olib tashlash"
          title="Xodimni olib tashlaysizmi?"
          description="Hisob o'chiriladi va admin panelga kira olmaydi. Audit jurnalidagi yozuvlari qoladi."
          confirmLabel="Olib tashlash"
          variant="dangerOutline"
          danger
          requireText="o'chirish"
        />
      )}
    </div>
  );
}

/** Ko'z tugmali parol maydoni (maket 22). */
function SecretInput({ label, name, value, onChange, autoComplete, error }: { label: string; name: string; value: string; onChange: (v: string) => void; autoComplete: string; error?: string }) {
  const [show, setShow] = useState(false);
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-bold text-muted">
      {label}
      <span className="relative">
        <input
          name={name}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          className={`${fieldClass} h-11 w-full pr-11 normal-case`}
        />
        <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Parolni yashirish' : "Parolni ko'rsatish"} className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-ink">
          {show ? <ICONS.eyeoff width={18} height={18} /> : <ICONS.eye width={18} height={18} />}
        </button>
      </span>
      {error && <span className="text-[12.5px] font-semibold text-danger">{error}</span>}
    </label>
  );
}

/** O'z parolini almashtirish: talab bajarilmaguncha «Saqlash» yopiq, talab ochiq yozilgan. */
export function ChangePasswordForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(changeOwnPasswordAction, {});
  useActionToast(state);
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state.ok) {
      setCurrent('');
      setPassword('');
      setRepeat('');
    }
  }
  const strong = password.length >= 10 && /[A-Za-z]/.test(password) && /\d/.test(password);
  const mismatch = repeat.length > 0 && repeat !== password;
  const valid = current.length > 0 && strong && repeat === password;
  const reset = () => {
    setCurrent('');
    setPassword('');
    setRepeat('');
  };
  return (
    <form action={action} className="flex max-w-[560px] flex-col gap-4">
      <SecretInput label="Joriy parol" name="current" value={current} onChange={setCurrent} autoComplete="current-password" />
      <SecretInput label="Yangi parol" name="password" value={password} onChange={setPassword} autoComplete="new-password" error={password.length > 0 && !strong ? 'Kamida 10 belgi, harf va raqam bo‘lsin' : undefined} />
      <SecretInput label="Yangi parolni takrorlang" name="repeat" value={repeat} onChange={setRepeat} autoComplete="new-password" error={mismatch ? 'Parollar bir xil emas' : undefined} />
      <p className="rounded-xl bg-accent-soft px-3.5 py-3 text-[13.5px] leading-5 font-medium text-ink">Parol kamida 10 belgidan iborat, harf va raqam bilan. Boshqa hisoblarda ishlatilmagan uzun va noyob parol tanlang.</p>
      {state.ok === false && state.message && (
        <p role="alert" className="text-[13px] font-semibold text-danger">
          {state.message}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={reset} className={btn('secondary')}>
          Bekor qilish
        </button>
        <button type="submit" disabled={pending || !valid} className={btn('primary')}>
          <ICONS.check width={16} height={16} /> {pending ? 'Saqlanmoqda…' : 'Parolni saqlash'}
        </button>
      </div>
    </form>
  );
}

const ROLE_NOTE = {
  admin: 'Administrator: nashr/arxiv, ishtirokchilar (Pro, tahrir, o\'chirish), xodimlar, audit va CSV.',
  editor: "Muharrir: savollar, statistika va natijalarni ko'radi, JSON yuklaydi, xabarlarni yopadi; nashr qila olmaydi.",
} as const;

/** Yon panel: rolni tanlash (o'zgarguncha saqlash yopiq), parolni yangilash va kirish huquqini bekor qilish (maket 17). */
export function StaffAccessPanel({ id, role, isSelf, lastAdmin }: { id: string; role: 'admin' | 'editor'; isSelf: boolean; lastAdmin: boolean }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(setStaffRoleAction, {});
  const [value, setValue] = useState<'admin' | 'editor'>(role);
  const [prevRole, setPrevRole] = useState(role);
  useActionToast(state);
  // Boshqa xodim tanlansa yoki rol serverda o'zgarsa, tanlov shu rolga qaytadi
  if (prevRole !== role) {
    setPrevRole(role);
    setValue(role);
  }
  const locked = isSelf || lastAdmin;
  return (
    <div className="flex flex-col gap-4">
      <form action={action} className="flex flex-col gap-3">
        <input type="hidden" name="userId" value={id} />
        <label className="flex flex-col gap-1.5 text-[13px] font-bold text-muted">
          Xodim roli
          <select name="role" value={value} disabled={locked} onChange={(e) => setValue(e.target.value as 'admin' | 'editor')} className={`${fieldClass} h-11 normal-case`}>
            <option value="admin">Administrator</option>
            <option value="editor">Muharrir</option>
          </select>
        </label>
        <p className="rounded-xl bg-accent-soft px-3.5 py-3 text-[13.5px] leading-5 font-medium text-ink">{ROLE_NOTE[value]}</p>
        {locked && <p className="text-[12.5px] font-medium text-muted">{isSelf ? "O'z rolingizni o'zgartirib bo'lmaydi." : "Oxirgi adminni pasaytirib bo'lmaydi."}</p>}
        <button type="submit" disabled={pending || locked || value === role} className={btn('primary', 'md', 'w-full')}>
          {pending ? 'Saqlanmoqda…' : "O'zgarishlarni saqlash"}
        </button>
      </form>
      <div className="flex flex-col items-start gap-2 border-t border-line pt-4">
        <ConfirmAction action={resetStaffPasswordAction} fields={{ userId: id }} label="Parolni yangilash" title="Yangi parol o'rnatasizmi?" description="Eski parol ishlamay qoladi. Yangi parolni xavfsiz kanal orqali bering." confirmLabel="O'rnatish" variant="ghost">
          <PasswordField autoFill />
        </ConfirmAction>
        {!isSelf && !lastAdmin && (
          <ConfirmAction
            action={removeStaffAction}
            fields={{ userId: id }}
            label="Kirish huquqini bekor qilish"
            title="Xodimni olib tashlaysizmi?"
            description="Hisob o'chiriladi va admin panelga kira olmaydi. Audit jurnalidagi yozuvlari qoladi."
            confirmLabel="Olib tashlash"
            variant="dangerOutline"
            danger
            requireText="o'chirish"
          />
        )}
      </div>
    </div>
  );
}
