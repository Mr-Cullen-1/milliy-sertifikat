import Link from 'next/link';
import { getI18n } from '@/lib/i18n/server';

/** "Xatolar daftari" bo'limining ikki sahifasi orasidagi yorliqlar (hisoblagichlar bilan): Xatolar | Saqlangan. */
export async function MistakesTabs({ current, counts }: { current: 'mistakes' | 'saved'; counts: { mistakes: number | null; saved: number | null } }) {
  const { t } = await getI18n();
  const tabs = [
    { key: 'mistakes' as const, href: '/mistakes', label: t('nav.mistakes'), n: counts.mistakes },
    { key: 'saved' as const, href: '/saved', label: t('nav.saved'), n: counts.saved },
  ];
  return (
    <nav aria-label={t('saved.tabsAria')} className="flex gap-[clamp(14px,3vw,40px)] border-b border-[#e7e7f0]">
      {tabs.map((tab) => {
        const on = current === tab.key;
        return (
          <Link
            key={tab.key}
            href={tab.href}
            aria-current={on ? 'page' : undefined}
            className={`-mb-px flex min-h-12 items-center gap-2.5 border-b-[3px] px-1 text-[17px] font-[600] tracking-[-.3px] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6041ce] ${on ? 'border-[#6041ce] text-[#5332bc]' : 'border-transparent text-[#6c6b83] hover:text-[#1e1b39]'}`}
          >
            {tab.label}
            {tab.n !== null && <span className={`rounded-[9px] px-2.5 py-0.5 text-[14px] font-[640] ${on ? 'bg-[#f0ebff] text-[#5a36cb]' : 'bg-[#f1f0f7] text-[#6c6b83]'}`}>{tab.n}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
