import Link from 'next/link';
import type { ReactNode } from 'react';

/** Ichki sahifalar uchun umumiy uslub tokenlari (maket: Aplus-Student-UX/ichki-sahifalar). Ranglar bosh sahifa bilan bir xil. */

export const card = 'rounded-3xl border border-[#e7e7f0] bg-white shadow-[0_4px_14px_-9px_#28224f18,0_2px_3px_-2px_#28224f08]';
export const cardSoft = 'rounded-3xl border border-[#e4defe] bg-[linear-gradient(106deg,#f0edff_0%,#ebe6ff_55%,#e5deff_100%)]';

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6041ce]';

/** Asosiy amal (to'q sariq). Sahifada bitta asosiy amal bo'ladi. */
export function btnPrimary(extra = '') {
  return `inline-flex min-h-11 items-center justify-center gap-2.5 rounded-[14px] bg-[linear-gradient(175deg,#ff6732,#f44b18)] px-5 text-[15px] font-[640] tracking-[-.3px] whitespace-nowrap text-white shadow-[0_3px_0_#d54412,0_9px_17px_-10px_#d1401499] transition hover:brightness-105 active:translate-y-px active:shadow-[0_2px_0_#d54412] disabled:cursor-not-allowed disabled:opacity-60 ${focus} ${extra}`;
}
/** Ikkinchi darajali amal (och binafsha). */
export function btnSoft(extra = '') {
  return `inline-flex min-h-11 items-center justify-center gap-2 rounded-[13px] bg-[#f3efff] px-4 text-[14.5px] font-[620] tracking-[-.2px] whitespace-nowrap text-[#5332bc] transition hover:bg-[#ece6ff] disabled:cursor-not-allowed disabled:opacity-60 ${focus} ${extra}`;
}
/** Oq, chegarali tugma. */
export function btnOutline(extra = '') {
  return `inline-flex min-h-11 items-center justify-center gap-2 rounded-[13px] border border-[#e1e0ec] bg-white px-4 text-[14.5px] font-[600] tracking-[-.2px] whitespace-nowrap text-[#1e1b39] transition hover:bg-[#faf9fe] disabled:cursor-not-allowed disabled:opacity-60 ${focus} ${extra}`;
}
export const focusRing = focus;

/** Sahifa asosiy konteyneri: kenglik, yon bo'shliq va balandlikka moslashadigan oraliq bosh sahifadagi kabi. */
export function PageMain({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <main id="main" className={`mx-auto flex w-full max-w-[2200px] flex-1 flex-col gap-[clamp(10px,2.2vh,24px)] page-x pt-[clamp(14px,3.2vh,35px)] pb-2 ${className}`}>
      {children}
    </main>
  );
}

/** Sarlavha: katta sarlavha, ostida izoh, o'ngda ixtiyoriy amal. */
export function PageHead({ title, lead, action }: { title: string; lead?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-[28px] leading-[1.15] font-[700] tracking-[-1.2px] text-[#1e1b39] sm:text-[clamp(26px,3.7vh,40px)] sm:tracking-[-1.7px]">{title}</h1>
        {lead && <p className="mt-1.5 text-[15.5px] leading-[1.5] font-[480] tracking-[-.25px] text-[#64617c] sm:text-[clamp(14.5px,1.8vh,17px)]">{lead}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** Kichik holat belgisi (rang + matn). */
export function Pill({ tone = 'neutral', children, className = '' }: { tone?: 'success' | 'brand' | 'neutral' | 'warn' | 'danger'; children: ReactNode; className?: string }) {
  const t = {
    success: 'bg-[#e8f8f1] text-[#137b5d]',
    brand: 'bg-[#f0ebff] text-[#5a36cb]',
    neutral: 'bg-[#f1f0f7] text-[#6c6b83]',
    warn: 'bg-[#fff3e6] text-[#b45309]',
    danger: 'bg-[#fdeceb] text-[#b8402b]',
  }[tone];
  return <span className={`inline-flex items-center gap-1.5 rounded-[10px] px-2.5 py-1 text-[13px] font-[620] whitespace-nowrap ${t} ${className}`}>{children}</span>;
}

/** Karta ichidagi havola-tugma uchun qulaylik. */
export function ButtonLink({ href, kind = 'soft', className = '', children }: { href: string; kind?: 'primary' | 'soft' | 'outline'; className?: string; children: ReactNode }) {
  const cls = kind === 'primary' ? btnPrimary(className) : kind === 'soft' ? btnSoft(className) : btnOutline(className);
  return (
    <Link href={href} className={cls}>
      {children}
    </Link>
  );
}

/** Bo'sh holat: matn + amal. */
export function EmptyCard({ children }: { children: ReactNode }) {
  return <div className={`${card} flex flex-col items-start gap-4 p-6 text-[16px] font-[500] text-[#52496d]`}>{children}</div>;
}
