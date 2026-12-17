'use client';

import { useActionState } from 'react';
import { createTesterAction, deleteParticipantAction, setParticipantProAction, testerLinkAction, updateParticipantAction, type ActionState } from '@/app/admin/actions';
import { GRADES } from '@/config/participant';
import { ConfirmAction } from './confirm';
import { CopyButton } from './copy-button';
import { useActionToast } from './toast';
import { btn, fieldClass, Field } from './ui';

function LinkBox({ link }: { link: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label="Kirish havolasi" className={`${fieldClass} h-8 w-full min-w-[260px] flex-1 bg-surface text-[12px]`} />
      <CopyButton value={link} label="Nusxalash" />
    </div>
  );
}

/** Pro huquqini berish/olib tashlash (tasdiqlash oynasi bilan). */
export function ProToggle({ id, isPro }: { id: string; isPro: boolean }) {
  return (
    <ConfirmAction
      action={setParticipantProAction}
      fields={{ userId: id, pro: isPro ? 'false' : 'true' }}
      label={isPro ? 'Pro ni olish' : 'Pro berish'}
      title={isPro ? 'Pro huquqini olib tashlaysizmi?' : 'Pro huquqini berasizmi?'}
      description={isPro ? 'Ishtirokchi qoralama/arxiv variantlarni ochib topshira olmaydi.' : "Ishtirokchi qoralama variantlarni ham ochib topshira oladi va tahlil to'liq ochiq bo'ladi."}
      confirmLabel={isPro ? 'Olib tashlash' : 'Berish'}
      variant={isPro ? 'secondary' : 'accent'}
    />
  );
}

/** Test akkaunt uchun bir martalik kirish havolasi (1 soat amal qiladi). */
export function TesterLinkButton({ id }: { id: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(testerLinkAction, {});
  useActionToast(state);
  return (
    <form action={action} className="flex flex-col gap-1.5">
      <input type="hidden" name="userId" value={id} />
      <button type="submit" disabled={pending} className={btn('secondary', 'sm')}>
        {pending ? '…' : 'Kirish havolasi'}
      </button>
      {state.link && <LinkBox link={state.link} />}
    </form>
  );
}

/** Ro'yxat qatori amallari: Pro berish/olib tashlash; test akkaunt uchun kirish havolasi. */
export function ParticipantActions({ id, isPro, isTester }: { id: string; isPro: boolean; isTester: boolean }) {
  return (
    <div className="flex min-w-[170px] flex-col items-start gap-2">
      <ProToggle id={id} isPro={isPro} />
      {isTester && <TesterLinkButton id={id} />}
    </div>
  );
}

/** Test o'quvchi akkaunti: Pro bilan yaratiladi va kirish havolasi beriladi. */
export function CreateTesterForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(createTesterAction, {});
  useActionToast(state);
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Test o'quvchi nomi">
          <input name="name" placeholder="Test o'quvchi" maxLength={60} className={`${fieldClass} normal-case`} />
        </Field>
        <button type="submit" disabled={pending} className={btn('primary')}>
          {pending ? '…' : 'Test akkaunt yaratish'}
        </button>
      </div>
      {state.message && (
        <p role="status" className={'text-[13px] font-semibold ' + (state.ok ? 'text-success-ink' : 'text-danger')}>
          {state.message}
        </p>
      )}
      {state.link && <LinkBox link={state.link} />}
    </form>
  );
}

/** Ishtirokchi ma'lumotini tuzatish (xato kiritilgan ism, telefon, sinf). */
export function EditParticipantForm({ id, name, phone, grade }: { id: string; name: string; phone: string; grade: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateParticipantAction, {});
  useActionToast(state);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="userId" value={id} />
      <Field label="Ism-familiya" className="min-w-[220px] flex-1">
        <input name="name" defaultValue={name} required minLength={2} maxLength={100} className={`${fieldClass} normal-case`} />
      </Field>
      <Field label="Telefon">
        <input name="phone" defaultValue={phone} required inputMode="tel" placeholder="+998901234567" className={`${fieldClass} normal-case`} />
      </Field>
      <Field label="Sinf">
        <select name="grade" defaultValue={grade} className={`${fieldClass} normal-case`}>
          {GRADES.map((g) => (
            <option key={g.value} value={g.value}>
              {g.label}
            </option>
          ))}
        </select>
      </Field>
      <button type="submit" disabled={pending} className={btn('primary')}>
        {pending ? 'Saqlanmoqda…' : 'Saqlash'}
      </button>
      {state.ok === false && state.message && (
        <p role="alert" className="w-full text-[13px] font-semibold text-danger">
          {state.message}
        </p>
      )}
    </form>
  );
}

/** Ishtirokchini butunlay o'chirish (urinishlar, mashqlar, xabarlar bilan). Qaytarib bo'lmaydi. */
export function DeleteParticipant({ id }: { id: string }) {
  return (
    <ConfirmAction
      action={deleteParticipantAction}
      fields={{ userId: id }}
      label="Ishtirokchini o'chirish"
      title="Ishtirokchini butunlay o'chirasizmi?"
      description="Profil, barcha urinishlar, mashq sessiyalari, saqlangan savollar va xabarlari o'chadi. Bu amalni qaytarib bo'lmaydi. Ma'lumotni o'chirish so'ralganda ishlating."
      confirmLabel="Butunlay o'chirish"
      variant="dangerOutline"
      danger
      requireText="o'chirish"
      redirectTo="/admin/participants"
    />
  );
}
