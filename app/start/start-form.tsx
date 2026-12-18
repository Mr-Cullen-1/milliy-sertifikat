'use client';

import Link from 'next/link';
import { useActionState, useState, type ReactNode } from 'react';
import { useT } from '@/components/i18n/provider';
import { CheckIcon, ChevronDownIcon, EyeIcon, EyeOffIcon, KeyIcon, PhoneIcon, ShieldIcon, UserIcon, ArrowRightIcon } from '@/components/panel/icons';
import { btnOutline, btnPrimary, card, focusRing } from '@/components/panel/ui';
import { GRADES } from '@/config/participant';
import { submitStart, type StartMode, type StartState } from './actions';

interface Props {
  defaults: { fullName: string; phone: string; grade: string };
  next: string;
  /** profilni tahrirlash rejimi: tablarsiz, saqlagach bosh sahifaga qaytadi */
  edit?: boolean;
}

const initialState: StartState = {};

const inputCls = (invalid: boolean) =>
  `h-[clamp(48px,6.2vh,56px)] w-full rounded-2xl border bg-white pr-12 pl-4 text-[16.5px] font-[480] text-[#1e1b39] placeholder:text-[#8a88a0] ${focusRing} ${invalid ? 'border-[#d9534a]' : 'border-[#e1e0ec]'}`;

function Field({ label, error, htmlFor, hint, children }: { label: string; error?: string; htmlFor: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="text-[15.5px] font-[640] text-[#1e1b39]">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-[13.5px] leading-[1.4] font-[480] text-[#64617c]">{hint}</p>}
      {error && (
        <p className="text-[14px] leading-5 font-[600] text-[#b8402b]" aria-live="polite">
          {error}
        </p>
      )}
    </div>
  );
}

/** Kirish maydoni: o'ng tomonda ikonka. */
function IconInput({ icon, ...props }: { icon: ReactNode } & React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  const { invalid, ...rest } = props;
  return (
    <span className="relative block">
      <input {...rest} aria-invalid={invalid} className={inputCls(!!invalid)} />
      <span aria-hidden className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[#6c6b83]">
        {icon}
      </span>
    </span>
  );
}

function PasswordInput({ id, name, autoComplete, placeholder, required, invalid }: { id: string; name: string; autoComplete: string; placeholder?: string; required?: boolean; invalid?: boolean }) {
  const t = useT();
  const [shown, setShown] = useState(false);
  return (
    <span className="relative block">
      <input id={id} name={name} type={shown ? 'text' : 'password'} autoComplete={autoComplete} placeholder={placeholder} required={required} aria-invalid={invalid} className={inputCls(!!invalid)} />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? t('start.hidePassword') : t('start.showPassword')}
        aria-pressed={shown}
        className={`absolute top-1/2 right-1.5 flex size-11 -translate-y-1/2 items-center justify-center rounded-xl text-[#6c6b83] hover:text-[#1e1b39] ${focusRing}`}
      >
        {shown ? <EyeOffIcon size={20} /> : <EyeIcon size={20} />}
      </button>
    </span>
  );
}

const tabCls = (on: boolean) =>
  `min-h-12 rounded-xl px-3 text-[15.5px] font-[620] transition ${focusRing} ${on ? 'bg-white text-[#5332bc] shadow-[0_1px_5px_-1px_#28224f30]' : 'text-[#52496d] hover:text-[#1e1b39]'}`;
const linkBtn = `min-h-11 rounded-lg px-1 text-[15.5px] font-[620] text-[#5332bc] hover:underline ${focusRing}`;

export function StartForm({ defaults, next, edit = false }: Props) {
  const t = useT();
  const [state, formAction, pending] = useActionState(submitStart, initialState);
  // Rejim: foydalanuvchi tanlaydi; server (masalan, "bu raqam bilan avval kirilgan") o'zgartirishi mumkin.
  const [picked, setPicked] = useState<StartMode>('register');
  const [pwOpen, setPwOpen] = useState(false);
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    if (state.mode) setPicked(state.mode);
    if (state.fieldErrors?.password || state.fieldErrors?.password2) setPwOpen(true);
  }
  const mode = picked;
  const v = state.values ?? { ...defaults, consent: edit };
  const errors = state.fieldErrors ?? {};
  const submitLabel = pending
    ? t('start.saving')
    : mode === 'login'
      ? t('start.loginSubmit')
      : mode === 'claim'
        ? t('start.claimSubmit')
        : mode === 'forgot'
          ? t('start.forgotSubmit')
          : edit
            ? t('start.editSave')
            : t('start.submit');

  const nameField = (
    <Field label={t('start.fullName')} error={errors.fullName} htmlFor="fullName">
      <IconInput id="fullName" name="fullName" type="text" autoComplete="name" placeholder={t('start.fullNamePlaceholder')} required defaultValue={v.fullName} invalid={!!errors.fullName} icon={<UserIcon size={20} />} />
    </Field>
  );
  const phoneField = (
    <Field label={t('start.phone')} error={errors.phone} htmlFor="phone">
      <IconInput id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder={t('start.phonePlaceholder')} required defaultValue={v.phone} invalid={!!errors.phone} icon={<PhoneIcon size={20} />} />
    </Field>
  );
  const gradeField = (
    <Field label={t('start.grade')} error={errors.grade} htmlFor="grade">
      <span className="relative block">
        <select id="grade" name="grade" required defaultValue={v.grade} aria-invalid={!!errors.grade} className={`${inputCls(!!errors.grade)} appearance-none`}>
          <option value="" disabled>
            {t('start.gradePlaceholder')}
          </option>
          {GRADES.map((g) => (
            <option key={g.value} value={g.value}>
              {t(`grades.${g.value}`)}
            </option>
          ))}
        </select>
        <ChevronDownIcon size={18} className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[#6c6b83]" />
      </span>
    </Field>
  );
  const messages = (
    <>
      {state.notice && (
        <p role="status" className="flex items-start gap-3 rounded-2xl bg-[#e8f8f1] px-4 py-3.5 text-[15.5px] leading-[1.5] font-[560] text-[#137b5d]">
          <CheckIcon size={20} className="mt-0.5 shrink-0" />
          {state.notice}
        </p>
      )}
      {state.message && (
        <p role="alert" className="rounded-2xl bg-[#fdeceb] px-4 py-3 text-[15px] leading-[1.5] font-[600] text-[#b8402b]">
          {state.message}
        </p>
      )}
    </>
  );
  const hidden = (
    <>
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="intent" value={mode} />
      {edit && <input type="hidden" name="edit" value="1" />}
    </>
  );

  // ---- Profilni tahrirlash (14): shaxsiy maydonlar va ixtiyoriy yangi parol alohida kartalarda; bo'sh parol avvalgisini o'chirmaydi ----
  if (edit) {
    return (
      <form action={formAction} noValidate key={mode} className="flex flex-col gap-[clamp(12px,2.4vh,24px)]">
        {hidden}
        <div className="grid gap-[clamp(12px,2.4vh,24px)] lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
          <section className={`${card} flex flex-col gap-[clamp(12px,2.2vh,22px)] p-[clamp(18px,2.8vh,34px)]`} aria-label={t('start.personalTitle')}>
            <h2 className="text-[clamp(20px,2.6vh,25px)] font-[680] tracking-[-.8px] text-[#1e1b39]">{t('start.personalTitle')}</h2>
            {nameField}
            {phoneField}
            {gradeField}
          </section>
          <section className={`${card} flex flex-col gap-[clamp(12px,2.2vh,22px)] p-[clamp(18px,2.8vh,34px)]`} aria-label={t('start.newPasswordTitle')}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[clamp(20px,2.6vh,25px)] font-[680] tracking-[-.8px] text-[#1e1b39]">{t('start.newPasswordTitle')}</h2>
              <span className="rounded-[10px] bg-[#f1f0f7] px-3 py-1.5 text-[14px] font-[620] text-[#6c6b83]">{t('start.optional')}</span>
            </div>
            <p className="flex items-start gap-3 rounded-2xl bg-[#f0ebff] px-4 py-3.5 text-[15px] leading-[1.5] font-[480] text-[#5332bc]">
              <KeyIcon size={20} className="mt-0.5 shrink-0" />
              {t('start.editBlank')}
            </p>
            <Field label={t('start.newPasswordTitle')} error={errors.password} htmlFor="password">
              <PasswordInput id="password" name="password" autoComplete="new-password" placeholder={t('start.passwordMin')} invalid={!!errors.password} />
            </Field>
            <Field label={t('start.passwordRepeat')} error={errors.password2} htmlFor="password2">
              <PasswordInput id="password2" name="password2" autoComplete="new-password" placeholder={t('start.passwordAgain')} invalid={!!errors.password2} />
            </Field>
          </section>
        </div>
        {messages}
        <div className="flex flex-wrap justify-end gap-3">
          <Link href="/profile" className={btnOutline('min-h-12 px-6')}>
            {t('start.editCancel')}
          </Link>
          <button type="submit" disabled={pending} className={btnPrimary('min-h-12 px-6')}>
            <CheckIcon size={18} />
            {submitLabel}
          </button>
        </div>
      </form>
    );
  }

  // ---- Yangi ishtirokchi / kirish / parol o'rnatish / tiklash (11, 13, 15, 16) ----
  const title = mode === 'register' ? t('start.formTitle') : mode === 'login' ? t('start.loginTitle') : mode === 'claim' ? t('start.claimTitle') : t('start.forgotTitle');
  const tabLoginOn = mode !== 'register';
  return (
    <form action={formAction} noValidate key={mode} className="flex flex-col gap-[clamp(12px,2.2vh,20px)]">
      {hidden}
      <div role="tablist" className="grid grid-cols-2 gap-1 rounded-2xl bg-[#f1f0f7] p-1">
        {(['register', 'login'] as const).map((m) => {
          const active = m === 'login' ? tabLoginOn : !tabLoginOn;
          return (
            <button key={m} type="button" role="tab" aria-selected={active} onClick={() => setPicked(m)} className={tabCls(active)}>
              {m === 'register' ? t('start.tabNew') : t('start.tabLogin')}
            </button>
          );
        })}
      </div>

      <h2 className="text-[clamp(22px,3vh,28px)] leading-tight font-[700] tracking-[-.9px] text-[#1e1b39]">{title}</h2>
      {mode === 'login' && <p className="text-[15.5px] leading-[1.55] font-[480] text-[#64617c]">{t('start.loginLead')}</p>}
      {mode === 'claim' && <p className="text-[15.5px] leading-[1.55] font-[480] text-[#64617c]">{t('start.claimLead')}</p>}
      {mode === 'forgot' && <p className="text-[15.5px] leading-[1.55] font-[480] text-[#64617c]">{t('start.forgotIntro')}</p>}

      {(mode === 'register' || mode === 'claim' || mode === 'forgot' || state.needName) && nameField}

      {mode === 'register' ? (
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          {phoneField}
          {gradeField}
        </div>
      ) : (
        phoneField
      )}

      {mode === 'register' && (
        <div className="rounded-2xl border border-[#e7e7f0] bg-[#fbfaff]">
          <button
            type="button"
            aria-expanded={pwOpen}
            aria-controls="optional-password"
            onClick={() => setPwOpen((o) => !o)}
            className={`flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 py-3 text-left ${focusRing}`}
          >
            <KeyIcon size={20} className="text-[#1e1b39]" />
            <span className="text-[16.5px] font-[640] text-[#1e1b39]">{t('start.passwordSet')}</span>
            <span className="rounded-[9px] bg-[#f1f0f7] px-2.5 py-1 text-[13.5px] font-[620] text-[#6c6b83]">{t('start.optional')}</span>
            <ChevronDownIcon size={18} className={`ml-auto text-[#1e1b39] transition ${pwOpen ? 'rotate-180' : ''}`} />
          </button>
          <p className="px-4 pb-3.5 text-[15px] leading-[1.5] font-[480] text-[#64617c]">{t('start.passwordSetHint')}</p>
          {/* yopiq bo'lsa ham maydonlar formada qoladi (bo'sh parol yuborilsa hech narsa o'zgarmaydi) */}
          <div id="optional-password" hidden={!pwOpen} className="flex flex-col gap-4 border-t border-[#e7e7f0] px-4 py-4">
            <Field label={t('start.passwordNew')} error={errors.password} htmlFor="password" hint={t('start.passwordHint')}>
              <PasswordInput id="password" name="password" autoComplete="new-password" placeholder={t('start.passwordMin')} invalid={!!errors.password} />
            </Field>
            <Field label={t('start.passwordRepeat')} error={errors.password2} htmlFor="password2">
              <PasswordInput id="password2" name="password2" autoComplete="new-password" invalid={!!errors.password2} />
            </Field>
          </div>
        </div>
      )}

      {mode === 'login' && (
        <>
          <Field label={t('start.password')} error={errors.password} htmlFor="password">
            <PasswordInput id="password" name="password" autoComplete="current-password" required invalid={!!errors.password} />
          </Field>
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <button type="button" onClick={() => setPicked('forgot')} className={linkBtn}>
              {t('start.forgot')}
            </button>
            <button type="button" onClick={() => setPicked('claim')} className={linkBtn}>
              {t('start.passwordSet')}
            </button>
          </div>
        </>
      )}

      {mode === 'claim' && (
        <>
          <Field label={t('start.passwordNewClaim')} error={errors.password} htmlFor="password">
            <PasswordInput id="password" name="password" autoComplete="new-password" required placeholder={t('start.passwordMin')} invalid={!!errors.password} />
          </Field>
          <Field label={t('start.passwordRepeat')} error={errors.password2} htmlFor="password2">
            <PasswordInput id="password2" name="password2" autoComplete="new-password" required invalid={!!errors.password2} />
          </Field>
        </>
      )}

      {mode === 'forgot' && (
        <p className="flex items-start gap-3 rounded-2xl bg-[#f0ebff] px-4 py-3.5 text-[15px] leading-[1.5] font-[480] text-[#5332bc]">
          <ShieldIcon size={20} className="mt-0.5 shrink-0" />
          {t('start.forgotInfo')}
        </p>
      )}

      {mode === 'register' && (
        <div className="flex flex-col gap-1">
          <label className="flex items-start gap-3 text-[14.5px] leading-[1.5] font-[480] text-[#52496d]">
            <input type="checkbox" name="consent" defaultChecked={v.consent} aria-invalid={!!errors.consent} className="mt-0.5 size-[22px] shrink-0 rounded-md accent-[#6041ce]" />
            <span>
              {t('start.consent')}{' '}
              <Link href="/privacy" className="font-[620] text-[#5332bc] underline-offset-4 hover:underline" target="_blank">
                {t('start.consentMore')}
              </Link>
            </span>
          </label>
          {errors.consent && (
            <p className="text-[14px] font-[600] text-[#b8402b]" aria-live="polite">
              {errors.consent}
            </p>
          )}
        </div>
      )}

      {messages}

      <button type="submit" disabled={pending} className={btnPrimary('min-h-[52px] w-full text-[16.5px]')}>
        {submitLabel}
        {mode !== 'forgot' && <ArrowRightIcon size={18} />}
      </button>

      {mode !== 'register' && mode !== 'login' && (
        <button type="button" onClick={() => setPicked('login')} className={`${linkBtn} self-center`}>
          {t('start.backToLogin')}
        </button>
      )}
    </form>
  );
}
