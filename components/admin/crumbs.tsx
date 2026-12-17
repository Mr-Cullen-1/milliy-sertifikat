'use client';

import Link from 'next/link';
import { Fragment, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { ICONS } from './icons';

export interface CrumbItem {
  label: string;
  href?: string;
}

const noop = () => () => {};
const slot = () => document.getElementById('admin-crumbs');

/** Yo'l ko'rsatkichi: sahifa (PageHeader) beradi, yuqori satrdagi bo'sh joyga (#admin-crumbs) chiziladi. Effektsiz: portal. */
export function CrumbPortal({ crumbs }: { crumbs: CrumbItem[] }) {
  const target = useSyncExternalStore(noop, slot, () => null);
  if (!target) return null;
  const all: CrumbItem[] = [{ label: 'Matematika', href: '/admin' }, ...crumbs];
  return createPortal(
    <ol className="flex min-w-0 items-center gap-2 text-[14px] font-medium text-muted">
      {all.map((c, i) => (
        <Fragment key={`${c.label}-${i}`}>
          {i > 0 && <ICONS.chevron width={14} height={14} className="shrink-0 text-faint" />}
          <li className="min-w-0 truncate">
            {c.href && i < all.length - 1 ? (
              <Link href={c.href} className="hover:text-ink hover:underline">
                {c.label}
              </Link>
            ) : (
              <span aria-current={i === all.length - 1 ? 'page' : undefined} className={i === all.length - 1 ? 'font-bold text-ink' : ''}>
                {c.label}
              </span>
            )}
          </li>
        </Fragment>
      ))}
    </ol>,
    target,
  );
}
