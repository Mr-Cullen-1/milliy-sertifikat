'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { useT } from '@/components/i18n/provider';
import { Button } from '@/components/ui/button';
import { GRADES } from '@/config/participant';
import { submitStart, type StartMode, type StartState } from './actions';

interface Props {
  defaults: { fullName: string; phone: string; grade: string };
  next: string;
  /** profilni tahrirlash rejimi: tablarsiz, saqlagach bosh sahifaga qaytadi */
  edit?: boolean;
}

const initialState: StartState = {};

export function StartForm({ defaults, next, edit = false }: Props) {
  const t = useT();
  const [state, formAction, pending] = useActionState(submitStart, initialState);
  // Rejim: foydalanuvchi tanlaydi; server (masalan, "bu raqam bilan avval kirilgan") o'zgartirishi mumkin.
  const [picked, setPicked] = useState<StartMode>('register');
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    if (state.mode) setPicked(state.mode);
  }
  const mode = picked;
  const v = state.values ?? { ...defaults, consent: edit };
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate key={mode}>
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="intent" value={mode} />
      {edit && <input type="hidden" name="edit" value="1" />}

      {!edit && (
        <div role="tablist" className="grid grid-cols-2 gap-2 rounded-2xl bg-surface p-1">
          {(['register', 'login'] as const).map((m) => {
            const active = m === 'login' ? mode !== 'register' : mode === 'register';
            return (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPicked(m)}
                className={'h-10 rounded-xl text-[15px] font-extrabold ' + (active ? 'bg-white text-ink shadow-card' : 'text-muted hover:text-ink')}
              >
                {m === 'register' ? t('start.tabNew') : t('start.tabLogin')}
              </button>
            );
          })}
        </div>
      )}

      {mode === 'login' && <p className="text-[15px] leading-6 font-semibold text-muted">{t('start.loginLead')}</p>}
      {mode === 'claim' && <p className="text-[15px] leading-6 font-semibold text-muted">{t('start.claimLead')}</p>}
      {mode === 'forgot' && <p className="text-[15px] leading-6 font-semibold text-muted">{t('start.forgotLead')}</p>}

      {(mode === 'register' || mode === 'claim' || mode === 'forgot' || state.needName) && (
        <Field label={t('start.fullName')} error={errors.fullName} htmlFor="fullName">
          <input
            id="fullName"
            name="fullName"
            type="text"
            autoComplete="name"
            placeholder={t('start.fullNamePlaceholder')}
            required
            defaultValue={v.fullName}
            aria-invalid={!!errors.fullName}
            className={inputClass(!!errors.fullName)}
          />
        </Field>
      )}

      <div className={mode === 'register' ? 'grid gap-4 sm:grid-cols-2' : 'flex flex-col gap-4'}>
        <Field label={t('start.phone')} error={errors.phone} htmlFor="phone">
          <input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder={t('start.phonePlaceholder')}
            required
            defaultValue={v.phone}
            aria-invalid={!!errors.phone}
            className={inputClass(!!errors.phone)}
          />
        </Field>

        {mode === 'register' && (
          <Field label={t('start.grade')} error={errors.grade} htmlFor="grade">
            <select id="grade" name="grade" required defaultValue={v.grade} aria-invalid={!!errors.grade} className={inputClass(!!errors.grade)}>
              <option value="" disabled>
                {t('start.gradePlaceholder')}
              </option>
              {GRADES.map((g) => (
                <option key={g.value} value={g.value}>
                  {t(`grades.${g.value}`)}
                </option>
              ))}
            </select>
          </Field>
        )}
      </div>

      {mode === 'register' && (
        <Field label={t('start.passwordNew')} error={errors.password} htmlFor="password" hint={t('start.passwordHint')}>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            className={inputClass(!!errors.password)}
          />
        </Field>
      )}

      {mode === 'register' && (
        <Field label={t('start.passwordRepeat')} error={errors.password2} htmlFor="password2">
          <input
            id="password2"
            name="password2"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password2}
            className={inputClass(!!errors.password2)}
          />
        </Field>
      )}

      {mode === 'login' && (
        <Field label={t('start.password')} error={errors.password} htmlFor="password">
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            aria-invalid={!!errors.password}
            className={inputClass(!!errors.password)}
          />
        </Field>
      )}

      {mode === 'claim' && (
        <>
          <Field label={t('start.passwordNewClaim')} error={errors.password} htmlFor="password">
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              aria-invalid={!!errors.password}
              className={inputClass(!!errors.password)}
            />
          </Field>
          <Field label={t('start.passwordRepeat')} error={errors.password2} htmlFor="password2">
            <input
              id="password2"
              name="password2"
              type="password"
              autoComplete="new-password"
              required
              aria-invalid={!!errors.password2}
              className={inputClass(!!errors.password2)}
            />
          </Field>
        </>
      )}

      {mode === 'register' && (
        <div className="flex flex-col gap-1">
          <label className="flex items-start gap-3 text-[14px] leading-5 font-bold text-ink">
            <input
              type="checkbox"
              name="consent"
              defaultChecked={v.consent}
              aria-invalid={!!errors.consent}
              className="mt-0.5 size-5 shrink-0 accent-[var(--color-brand)]"
            />
            <span>
              {t('start.consent')}{' '}
              <Link href="/privacy" className="text-accent underline underline-offset-4" target="_blank">
                {t('start.consentMore')}
              </Link>
            </span>
          </label>
          {errors.consent && (
            <p className="text-[14px] font-bold text-danger" aria-live="polite">
              {errors.consent}
            </p>
          )}
        </div>
      )}

      {state.notice && (
        <p
          role="status"
          className="rounded-2xl border-2 border-success-line bg-success-soft px-4 py-3 text-[15px] leading-6 font-bold text-success-ink"
        >
          {state.notice}
        </p>
      )}

      {state.message && (
        <p role="alert" className="text-[15px] font-bold text-danger">
          {state.message}
        </p>
      )}

      <Button type="submit" disabled={pending} className="w-full">
        {pending
          ? t('start.saving')
          : mode === 'login'
            ? t('start.loginSubmit')
            : mode === 'claim'
              ? t('start.claimSubmit')
              : mode === 'forgot'
                ? t('start.forgotSubmit')
                : edit
                  ? t('start.editSave')
                  : t('start.submit')}
      </Button>

      {edit && (
        <Link href="/" className={linkBtn + ' text-center'}>
          {t('start.editCancel')}
        </Link>
      )}

      {mode !== 'register' && (
        <div className="flex flex-col items-center gap-2">
          {mode !== 'login' && (
            <button type="button" onClick={() => setPicked('login')} className={linkBtn}>
              {t('start.haveAccount')}
            </button>
          )}
          {mode !== 'claim' && (
            <button type="button" onClick={() => setPicked('claim')} className={linkBtn}>
              {t('start.noPassword')}
            </button>
          )}
          {mode !== 'forgot' && (
            <button type="button" onClick={() => setPicked('forgot')} className={linkBtn}>
              {t('start.forgot')}
            </button>
          )}
        </div>
      )}
    </form>
  );
}

const linkBtn = 'text-center text-[15px] font-bold text-accent underline underline-offset-4';

// Figma B: Choice kartasi uslubi (2px chegara, 5px pastki chegara, 16px radius); zich: balandlikni tejash uchun.
const inputClass = (invalid: boolean) =>
  'h-[52px] w-full rounded-2xl border-2 border-b-[5px] bg-white px-4 text-[17px] font-bold text-ink outline-none ' +
  'placeholder:font-semibold placeholder:text-faint focus:border-accent ' +
  (invalid ? 'border-danger' : 'border-line');

function Field({
  label,
  error,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  error?: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-[15px] font-extrabold text-ink">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-[13px] leading-[18px] font-semibold text-muted">{hint}</p>}
      {error && (
        <p className="text-[14px] leading-5 font-bold text-danger" aria-live="polite">
          {error}
        </p>
      )}
    </div>
  );
}
