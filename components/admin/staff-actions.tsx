'use client';

import { useActionState, useRef, useState } from 'react';
import { changeOwnPasswordAction, createStaffAction, removeStaffAction, resetStaffPasswordAction, setStaffRoleAction, type ActionState } from '@/app/admin/actions';
import { ConfirmAction } from './confirm';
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
export function CreateStaffForm() {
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
    <form key={formKey} ref={formRef} action={action} className="grid gap-4 md:grid-cols-2">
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

/** O'z parolini almashtirish. */
export function ChangePasswordForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(changeOwnPasswordAction, {});
  useActionToast(state);
  const [formKey, setFormKey] = useState(0);
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state.ok) setFormKey((k) => k + 1);
  }
  return (
    <form key={formKey} action={action} className="flex max-w-[420px] flex-col gap-3">
      <Field label="Joriy parol">
        <input name="current" type="password" required autoComplete="current-password" className={`${fieldClass} normal-case`} />
      </Field>
      <Field label="Yangi parol">
        <input name="password" type="password" required minLength={10} autoComplete="new-password" className={`${fieldClass} normal-case`} />
      </Field>
      <Field label="Yangi parolni takrorlang">
        <input name="repeat" type="password" required minLength={10} autoComplete="new-password" className={`${fieldClass} normal-case`} />
      </Field>
      <div>
        <button type="submit" disabled={pending} className={btn('primary')}>
          {pending ? 'Saqlanmoqda…' : 'Parolni almashtirish'}
        </button>
      </div>
      {state.ok === false && state.message && (
        <p role="alert" className="text-[13px] font-semibold text-danger">
          {state.message}
        </p>
      )}
    </form>
  );
}
