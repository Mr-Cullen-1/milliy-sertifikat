import Link from 'next/link';
import type { ReactNode } from 'react';
import { ClickRow } from './click-row';

// Admin panelning umumiy komponentlari (server komponentlar). Sahifalar shu yerdan oladi: takrorlanish yo'q.
// Uslub: zich, tinch (LMS/CRM), o'quvchi ilovasidagi "o'yin" bezaklarisiz; tokenlar umumiy (app/globals.css).

export { fmtDate, fmtDateTime, pageParam, strParam } from '@/lib/admin/format';

// --- Tugmalar ---

const BTN = {
  primary: 'border-brand bg-brand text-white shadow-[0_6px_14px_-8px_rgba(232,89,12,0.9)] hover:bg-brand-edge hover:border-brand-edge',
  accent: 'border-accent bg-accent text-white hover:brightness-110',
  secondary: 'border-line-strong bg-white text-ink hover:bg-surface',
  danger: 'border-danger bg-danger text-white hover:brightness-95',
  dangerOutline: 'border-danger/40 bg-white text-danger hover:bg-danger/5',
  ghost: 'border-transparent bg-transparent text-muted hover:bg-surface hover:text-ink',
} as const;
export type BtnVariant = keyof typeof BTN;

const BTN_SIZE = { md: 'h-10 px-4 text-[14px]', sm: 'h-8 px-3 text-[13px]' } as const;

export const btn = (variant: BtnVariant = 'secondary', size: keyof typeof BTN_SIZE = 'md', extra = ''): string =>
  `inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border font-bold whitespace-nowrap transition ` +
  `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50 ` +
  `${BTN[variant]} ${BTN_SIZE[size]} ${extra}`;

export function LinkBtn({ href, variant = 'secondary', size = 'md', children, download }: { href: string; variant?: BtnVariant; size?: keyof typeof BTN_SIZE; children: ReactNode; download?: boolean }) {
  // Eksport (fayl) havolalari <a>, qolganlari <Link>
  if (download) {
    return (
      <a href={href} className={btn(variant, size)}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={btn(variant, size)}>
      {children}
    </Link>
  );
}

export const linkClass = 'font-bold text-accent underline-offset-4 hover:underline';

// --- Sahifa tuzilmasi ---

export interface Crumb {
  label: string;
  href?: string;
}

export function PageHeader({ title, description, crumbs, children }: { title: string; description?: ReactNode; crumbs?: Crumb[]; children?: ReactNode }) {
  return (
    <header className="flex flex-col gap-2">
      {crumbs && crumbs.length > 0 && (
        <nav aria-label="Joylashuv" className="flex flex-wrap items-center gap-1.5 text-[13px] font-bold text-muted">
          {crumbs.map((c, i) => (
            <span key={`${c.label}-${i}`} className="flex items-center gap-1.5">
              {c.href ? (
                <Link href={c.href} className="hover:text-ink hover:underline">
                  {c.label}
                </Link>
              ) : (
                <span aria-current="page" className="text-ink">
                  {c.label}
                </span>
              )}
              {i < crumbs.length - 1 && <span aria-hidden>/</span>}
            </span>
          ))}
        </nav>
      )}
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="font-heading text-[30px] leading-9 font-semibold tracking-tight text-ink">{title}</h1>
          {description && <p className="max-w-[760px] text-[14px] leading-6 font-medium text-muted">{description}</p>}
        </div>
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      </div>
    </header>
  );
}

export function Card({
  title,
  description,
  actions,
  children,
  className = '',
}: {
  title?: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(30,27,57,0.04)] ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            {title && <h2 className="font-heading text-[17px] leading-6 font-semibold text-ink">{title}</h2>}
            {description && <p className="text-[13px] leading-5 font-medium text-muted">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

const STAT_TONE = { default: 'text-ink', warn: 'text-brand-ink', danger: 'text-danger', ok: 'text-success-ink' } as const;
const ICON_TONE = { purple: 'bg-accent-soft text-accent', orange: 'bg-brand-tint text-brand-ink', green: 'bg-success-soft text-success-ink', blue: 'bg-[#e8f1ff] text-[#2a62c9]', gray: 'bg-track text-muted' } as const;
export type IconTone = keyof typeof ICON_TONE;

/**
 * Ko'rsatkich kartasi; href berilsa butun karta bosiladi (tegishli ro'yxatga o'tish).
 * icon (+ iconTone) va chart (kichik chiziqcha) ixtiyoriy: asosiy ko'rsatkichlar uchun.
 */
export function Stat({
  label,
  value,
  unit,
  hint,
  href,
  tone = 'default',
  icon,
  iconTone = 'purple',
  chart,
}: {
  label: string;
  value: ReactNode;
  unit?: ReactNode;
  hint?: ReactNode;
  href?: string;
  tone?: keyof typeof STAT_TONE;
  icon?: ReactNode;
  iconTone?: IconTone;
  chart?: ReactNode;
}) {
  const body = (
    <>
      <span className="flex items-center gap-2.5 text-[14px] font-semibold text-ink-soft">
        {icon && <span className={`flex size-9 items-center justify-center rounded-xl ${ICON_TONE[iconTone]}`}>{icon}</span>}
        {label}
      </span>
      <span className="flex items-end justify-between gap-2">
        <span className="flex flex-col gap-0.5">
          <span className={`font-heading text-[30px] leading-9 font-semibold tabular-nums ${STAT_TONE[tone]}`}>
            {value}
            {unit && <span className="ml-1.5 text-[15px] font-semibold text-muted">{unit}</span>}
          </span>
          {hint && <span className="text-[12.5px] font-semibold text-muted">{hint}</span>}
        </span>
        {chart}
      </span>
    </>
  );
  const cls = 'flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 shadow-[0_1px_2px_rgba(30,27,57,0.04)]';
  return href ? (
    <Link href={href} className={`${cls} transition hover:border-accent/40 hover:shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

const TONES = {
  gray: 'bg-track text-muted',
  green: 'bg-success-soft text-success-ink',
  orange: 'bg-brand-tint text-brand-ink',
  purple: 'bg-accent-soft text-accent',
  red: 'bg-danger/10 text-danger',
} as const;
export type Tone = keyof typeof TONES;

const DOTS = { gray: 'bg-faint', green: 'bg-success', orange: 'bg-brand', purple: 'bg-accent', red: 'bg-danger' } as const;

/** Holat nishoni: dot — rangga qo'shimcha nuqta (rang yagona belgi bo'lib qolmasligi uchun matn bilan birga). */
export function Badge({ tone = 'gray', dot = false, children }: { tone?: Tone; dot?: boolean; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] leading-5 font-bold whitespace-nowrap ${TONES[tone]}`}>
      {dot && <span className={`size-1.5 rounded-full ${DOTS[tone]}`} aria-hidden />}
      {children}
    </span>
  );
}

export const EXAM_STATUS: Record<string, { label: string; tone: Tone }> = {
  draft: { label: 'Qoralama', tone: 'gray' },
  published: { label: 'Ochiq', tone: 'green' },
  archived: { label: 'Arxiv', tone: 'orange' },
};

export const QUESTION_STATUS: Record<string, { label: string; tone: Tone }> = {
  draft: { label: 'Qoralama', tone: 'gray' },
  review: { label: "Ko'rib chiqilmoqda", tone: 'purple' },
  published: { label: 'Nashr etilgan', tone: 'green' },
  archived: { label: 'Arxiv', tone: 'orange' },
};

/** Urinish holati nishoni (bir joyda: ro'yxatlar va tafsilotda bir xil) */
export function AttemptStatusBadge({ status }: { status: 'in_progress' | 'submitted' }) {
  return (
    <Badge dot tone={status === 'submitted' ? 'green' : 'purple'}>
      {status === 'submitted' ? 'Topshirgan' : 'Jarayonda'}
    </Badge>
  );
}

export function EmptyState({ title, hint, action }: { title: string; hint?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-dashed border-line-strong bg-white px-4 py-10 text-center">
      <p className="text-[15px] font-bold text-ink">{title}</p>
      {hint && <p className="max-w-[460px] text-[13px] leading-5 font-medium text-muted">{hint}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** Ma'lumot / ogohlantirish bloki */
export function Notice({ tone = 'info', title, children }: { tone?: 'info' | 'warn' | 'danger' | 'ok'; title?: string; children: ReactNode }) {
  const cls = {
    info: 'border-accent/25 bg-accent-soft text-ink',
    warn: 'border-gold-edge/40 bg-warn-soft text-ink',
    danger: 'border-danger/30 bg-danger/5 text-ink',
    ok: 'border-success-line bg-success-soft text-ink',
  }[tone];
  return (
    <div role={tone === 'danger' ? 'alert' : 'note'} className={`flex flex-col gap-0.5 rounded-2xl border px-4 py-3 text-[14px] leading-6 font-medium ${cls}`}>
      {title && <p className="font-bold">{title}</p>}
      <div>{children}</div>
    </div>
  );
}

// --- Yorliqlar (tablar) ---

export function Tabs({ items }: { items: { label: string; href: string; active: boolean; count?: number | string }[] }) {
  return (
    <div role="tablist" className="flex flex-wrap gap-1 border-b border-line">
      {items.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          role="tab"
          aria-selected={t.active}
          className={
            '-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2 text-[14px] font-bold transition ' +
            (t.active ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink')
          }
        >
          {t.label}
          {t.count !== undefined && <span className="rounded-full bg-track px-1.5 text-[12px] leading-5 font-bold text-muted">{t.count}</span>}
        </Link>
      ))}
    </div>
  );
}

// --- Jadval ---

export interface Column {
  label: string;
  /** o'ngga tekislash (raqamlar) */
  right?: boolean;
  /** saralash kaliti (sort parametri); berilsa sarlavha havolaga aylanadi */
  sortKey?: string;
  className?: string;
}

export interface SortState {
  basePath: string;
  params: Record<string, string | undefined>;
  current: string | undefined;
  dir: 'asc' | 'desc';
}

function sortHref(s: SortState, key: string): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(s.params)) if (v && k !== 'page' && k !== 'sort' && k !== 'dir') qs.set(k, v);
  qs.set('sort', key);
  qs.set('dir', s.current === key && s.dir === 'asc' ? 'desc' : 'asc');
  return `${s.basePath}?${qs.toString()}`;
}

export function Table({ columns, children, empty, sort, caption }: { columns: (Column | string)[]; children: ReactNode; empty?: ReactNode; sort?: SortState; caption?: string }) {
  const cols = columns.map((c) => (typeof c === 'string' ? { label: c } : c)) as Column[];
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(30,27,57,0.04)]">
      <table className="w-full min-w-[640px] border-collapse text-left text-[14px]">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-surface text-[12px] font-bold tracking-wide text-muted uppercase">
          <tr>
            {cols.map((c, i) => {
              const active = sort && c.sortKey && sort.current === c.sortKey;
              return (
                <th
                  key={`${c.label}-${i}`}
                  scope="col"
                  aria-sort={active ? (sort!.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                  className={`px-3 py-2.5 whitespace-nowrap ${c.right ? 'text-right' : ''} ${c.className ?? ''}`}
                >
                  {sort && c.sortKey ? (
                    <Link href={sortHref(sort, c.sortKey)} className={`inline-flex items-center gap-1 hover:text-ink ${active ? 'text-ink' : ''}`}>
                      {c.label}
                      <span aria-hidden>{active ? (sort.dir === 'asc' ? '↑' : '↓') : '↕'}</span>
                    </Link>
                  ) : (
                    c.label || <span className="sr-only">Amal</span>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="font-medium text-ink [&_td]:px-3 [&_td]:py-2.5 [&_td]:align-middle [&_tr]:border-t [&_tr]:border-line">{children}</tbody>
      </table>
      {empty && <div className="border-t border-line px-3 py-6 text-center text-[14px] font-medium text-muted">{empty}</div>}
    </div>
  );
}

/** Qator: href berilsa butun qator bosiladi (ichidagi havola/tugmalar o'z ishini qiladi). */
export function Row({ href, children, tone }: { href?: string; children: ReactNode; tone?: 'warn' }) {
  const bg = tone === 'warn' ? 'bg-warn-soft/60' : '';
  if (!href) return <tr className={bg}>{children}</tr>;
  return (
    <ClickRow href={href} className={bg}>
      {children}
    </ClickRow>
  );
}

/** Raqamli katak: o'ngga tekislangan, bir xil kenglikdagi raqamlar */
export function Num({ children }: { children: ReactNode }) {
  return <td className="text-right tabular-nums">{children}</td>;
}

// --- Sahifalash ---

function pageHref(basePath: string, params: Record<string, string | undefined>, p: number): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v && k !== 'page') qs.set(k, v);
  if (p > 1) qs.set('page', String(p));
  const s = qs.toString();
  return s ? `${basePath}?${s}` : basePath;
}

/** Sahifalash: boshqa query parametrlarini saqlaydi; raqamli oyna bilan. */
export function Pager({ basePath, params, page, total, pageSize }: { basePath: string; params: Record<string, string | undefined>; page: number; total: number; pageSize: number }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const window: number[] = [];
  for (let p = Math.max(1, page - 2); p <= Math.min(pages, page + 2); p++) window.push(p);
  const item = 'inline-flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 text-[13px] font-bold';
  return (
    <nav aria-label="Sahifalash" className="flex flex-wrap items-center justify-between gap-2 text-[13px] font-semibold text-muted">
      <span>
        {total === 0 ? 'Natija yo‘q' : `${from}–${to} / ${total}`}
      </span>
      {pages > 1 && (
        <div className="flex items-center gap-1">
          {page > 1 && (
            <Link href={pageHref(basePath, params, page - 1)} className={`${item} border-line-strong bg-white text-ink hover:bg-surface`}>
              ←
            </Link>
          )}
          {window[0]! > 1 && (
            <>
              <Link href={pageHref(basePath, params, 1)} className={`${item} border-line bg-white text-ink hover:bg-surface`}>
                1
              </Link>
              {window[0]! > 2 && <span aria-hidden>…</span>}
            </>
          )}
          {window.map((p) => (
            <Link
              key={p}
              href={pageHref(basePath, params, p)}
              aria-current={p === page ? 'page' : undefined}
              className={`${item} ${p === page ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-white text-ink hover:bg-surface'}`}
            >
              {p}
            </Link>
          ))}
          {window[window.length - 1]! < pages && (
            <>
              {window[window.length - 1]! < pages - 1 && <span aria-hidden>…</span>}
              <Link href={pageHref(basePath, params, pages)} className={`${item} border-line bg-white text-ink hover:bg-surface`}>
                {pages}
              </Link>
            </>
          )}
          {page < pages && (
            <Link href={pageHref(basePath, params, page + 1)} className={`${item} border-line-strong bg-white text-ink hover:bg-surface`}>
              →
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}

// --- Filtrlar ---

export const fieldClass =
  'h-10 rounded-xl border border-line-strong bg-white px-3 text-[14px] font-medium text-ink outline-none focus:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent';

export function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`flex flex-col gap-1 text-[12px] font-bold tracking-wide text-muted uppercase ${className}`}>
      {label}
      {children}
    </label>
  );
}

export function SelectField({ label, name, value, options, all = 'Hammasi' }: { label: string; name: string; value: string | undefined; options: { value: string; label: string }[]; all?: string }) {
  return (
    <Field label={label}>
      <select name={name} defaultValue={value ?? ''} className={`${fieldClass} normal-case`}>
        <option value="">{all}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function InputField({ label, name, value, placeholder, type = 'text', className = '' }: { label: string; name: string; value: string | undefined; placeholder?: string; type?: 'text' | 'search' | 'date'; className?: string }) {
  return (
    <Field label={label} className={className}>
      <input name={name} type={type} defaultValue={value ?? ''} placeholder={placeholder} className={`${fieldClass} normal-case`} />
    </Field>
  );
}

/** GET shakli: filtrlar URLda saqlanadi. "Tozalash" faol filtr bo'lsa ko'rinadi, faol filtrlar belgilar (chip) bilan. */
export function FilterBar({ basePath, active, children }: { basePath: string; active: { label: string; value: string }[]; children: ReactNode }) {
  return (
    <section aria-label="Filtrlar" className="flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-3.5 shadow-[0_1px_2px_rgba(30,27,57,0.04)]">
      <form method="get" action={basePath} className="flex flex-wrap items-end gap-3">
        {children}
        <button type="submit" className={btn('primary')}>
          Qo‘llash
        </button>
        {active.length > 0 && (
          <Link href={basePath} className={btn('ghost')}>
            Tozalash
          </Link>
        )}
      </form>
      {active.length > 0 && (
        <ul className="flex flex-wrap items-center gap-1.5 text-[12px] font-bold text-muted">
          <li>Faol filtrlar:</li>
          {active.map((a) => (
            <li key={`${a.label}-${a.value}`} className="rounded-full bg-accent-soft px-2.5 py-0.5 text-accent">
              {a.label}: {a.value}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Kalit/qiymat ro'yxati (tafsilot sahifalarida meta ma'lumot) */
export function Meta({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-2 text-[14px] sm:grid-cols-2 lg:grid-cols-4">
      {items.map((i) => (
        <div key={i.label} className="flex flex-col">
          <dt className="text-[12px] font-bold tracking-wide text-muted uppercase">{i.label}</dt>
          <dd className="font-semibold text-ink">{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// --- Segmentli almashtirgich va avatar ---

/** Segmentli almashtirgich (davr, tur kabi tez filtrlar): havolalar, URL holatni saqlaydi. */
export function SegTabs({ label, items }: { label: string; items: { label: string; href: string; active: boolean; count?: number | string }[] }) {
  return (
    <nav aria-label={label} className="inline-flex max-w-full flex-wrap gap-0.5 rounded-xl bg-track p-1">
      {items.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.active ? 'page' : undefined}
          className={
            'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-bold whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-accent ' +
            (t.active ? 'bg-white text-accent shadow-[0_1px_2px_rgba(30,27,57,0.12)]' : 'text-muted hover:text-ink')
          }
        >
          {t.label}
          {t.count !== undefined && <span className={t.active ? 'text-accent/70' : 'text-faint'}>· {t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

const AVATAR_TONES = ['bg-accent-soft text-accent', 'bg-brand-tint text-brand-ink', 'bg-success-soft text-success-ink', 'bg-[#e8f1ff] text-[#2a62c9]'] as const;

/** Ism bosh harflari bilan doira. Rang ismdan barqaror tanlanadi (bir odam doim bir xil rangda). */
export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const text = ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : '')).toUpperCase();
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return (
    <span aria-hidden style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }} className={`flex shrink-0 items-center justify-center rounded-full font-extrabold ${AVATAR_TONES[h % AVATAR_TONES.length]}`}>
      {text}
    </span>
  );
}

// --- Yig'ma ko'rsatkichlar qatori, qiyinlik nishoni, foiz chizig'i ---

/** Bitta kartadagi bir necha ko'rsatkich (variant, ishtirokchi sarlavhasi ostida): ajratgich chiziqlar bilan. */
export function StatStrip({ items }: { items: { label: string; value: ReactNode; unit?: ReactNode; hint?: ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-y-4 rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(30,27,57,0.04)] lg:grid-cols-4 lg:gap-y-0 lg:[&>div+div]:border-l lg:[&>div+div]:border-line lg:[&>div+div]:pl-6">
      {items.map((i) => (
        <div key={i.label} className="flex flex-col gap-1 pr-4">
          <dt className="text-[13.5px] font-semibold text-muted">{i.label}</dt>
          <dd className="font-heading text-[28px] leading-8 font-semibold tabular-nums text-ink">
            {i.value}
            {i.unit && <span className="ml-1.5 text-[15px] font-semibold text-muted">{i.unit}</span>}
          </dd>
          {i.hint && <dd className="text-[12.5px] font-semibold text-muted">{i.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}

const DIFF_TONE = { L1: 'bg-[#e8f1ff] text-[#2a62c9]', L2: 'bg-accent-soft text-accent', L3: 'bg-brand-tint text-brand-ink' } as const;

/** Qiyinlik darajasi (L1/L2/L3) rangli yorliq bilan; matn doim bor, rang qo'shimcha. */
export function DifficultyBadge({ level }: { level: string | null | undefined }) {
  if (!level) return <>—</>;
  return <span className={`inline-flex rounded-md px-2 py-0.5 text-[12px] leading-5 font-bold ${DIFF_TONE[level as keyof typeof DIFF_TONE] ?? 'bg-track text-muted'}`}>{level}</span>;
}

/** Foiz chizig'i: ko'rsatkich 0–100. warn=true bo'lsa to'q sariq (e'tibor talab). Qiymat yo'q bo'lsa tire. */
export function RateBar({ value, warn = false }: { value: number | null; warn?: boolean }) {
  if (value === null) return <span className="text-muted">—</span>;
  return (
    <span className="flex min-w-[140px] items-center gap-2.5">
      <span className="h-2 flex-1 overflow-hidden rounded-full bg-track" aria-hidden>
        <span className={`block h-full rounded-full ${warn ? 'bg-brand' : 'bg-accent'}`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </span>
      <span className="w-10 text-right font-bold tabular-nums">{value}%</span>
    </span>
  );
}
