'use client';

import { useActionState, useState } from 'react';
import { ICONS } from '@/components/admin/icons';
import { adminLoginAction, type LoginState } from '../actions';

const wrap = 'flex h-12 items-center gap-2.5 rounded-xl border border-line-strong bg-white px-3.5 text-muted transition focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15';
const input = 'h-full min-w-0 flex-1 bg-transparent text-[15px] font-medium text-ink outline-none placeholder:text-faint';

export function AdminLoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(adminLoginAction, {});
  const [show, setShow] = useState(false);
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-[14px] font-bold text-ink">
          Elektron pochta
        </label>
        <div className={wrap}>
          <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="M3 7l9 6 9-6" />
          </svg>
          <input id="email" name="email" type="email" autoComplete="username" required placeholder="admin@example.com" className={input} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-[14px] font-bold text-ink">
          Parol
        </label>
        <div className={wrap}>
          <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 018 0v4" />
          </svg>
          <input id="password" name="password" type={show ? 'text' : 'password'} autoComplete="current-password" required className={input} />
          <button type="button" onClick={() => setShow((v) => !v)} aria-pressed={show} aria-label={show ? 'Parolni yashirish' : 'Parolni ko‘rsatish'} className="flex size-8 items-center justify-center rounded-lg hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-accent">
            <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              {show ? (
                <path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0112 6c5 0 9 6 9 6a15 15 0 01-3 3.5M6.6 7.6A15 15 0 003 12s4 6 9 6a9.5 9.5 0 004-.9M9.9 9.9a3 3 0 004.2 4.2" />
              ) : (
                <>
                  <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
                  <circle cx="12" cy="12" r="3" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>
      {state.error && (
        <p role="alert" className="rounded-xl bg-danger/5 px-3.5 py-2.5 text-[14px] font-bold text-danger">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-[16px] font-bold text-white shadow-[0_8px_18px_-10px_rgba(232,89,12,0.9)] transition hover:bg-brand-edge focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
      >
        {pending ? 'Tekshirilmoqda…' : 'Kirish'}
        {!pending && <ICONS.arrow width={18} height={18} />}
      </button>
      <p className="flex items-center justify-center gap-2 text-[13px] font-medium text-muted">
        <ICONS.help width={16} height={16} /> Kirishda muammo bo‘lsa, administratorga murojaat qiling.
      </p>
    </form>
  );
}
