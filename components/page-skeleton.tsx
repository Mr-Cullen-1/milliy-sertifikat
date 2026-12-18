import type { NavKey } from './nav-links';
import { PageShell } from './page-shell';

/** Yuklanish holati uchun bo'sh joy (Suspense fallback): navbar va footer darrov chiqadi, kontent o'rni pulsatsiya qiladi. */
export function BlockSkeleton({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden className={`flex w-full flex-col gap-4 ${className}`}>
      <div className="h-[132px] animate-pulse rounded-3xl border border-[#e7e7f0] bg-white/70" />
      <div className="h-[220px] animate-pulse rounded-3xl border border-[#e7e7f0] bg-white/70" />
    </div>
  );
}

export function PageSkeleton({ active, minimal = false }: { active?: NavKey; minimal?: boolean }) {
  return (
    <PageShell active={active} minimal={minimal}>
      <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col page-x py-8">
        <BlockSkeleton />
      </main>
    </PageShell>
  );
}
