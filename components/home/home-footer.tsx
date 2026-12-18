import Link from 'next/link';
import type { Translate } from '@/lib/home/types';

/** Bosh sahifa footeri (maket): mualliflik, "natijalar taxminiy" izohi, maxfiylik havolasi; chiziq bilan ajratilgan. */
export function HomeFooter({ t, year }: { t: Translate; year: number }) {
  return (
    <footer className="mx-auto mt-[30px] w-full xl:mt-[clamp(9px,2.4vh,30px)] max-w-[2200px] shrink-0 page-x">
      <div className="flex flex-col gap-2 border-t border-[#e4e4ee] pt-[21px] pb-[23px] xl:pt-[clamp(8px,2vh,21px)] xl:pb-[clamp(8px,2.2vh,23px)] text-[13px] leading-[1.45] font-[455] tracking-[-.3px] text-[#868399] md:flex-row md:items-center md:justify-between md:gap-6">
        <span>{t('home.copyright', { year })}</span>
        <span className="md:text-center">{t('home.disclaimer')}</span>
        <Link href="/privacy" className="-my-1 w-fit rounded py-1 hover:text-[#5a36cb] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
          {t('home.privacy')}
        </Link>
      </div>
    </footer>
  );
}
