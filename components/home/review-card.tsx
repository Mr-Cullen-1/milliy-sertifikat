import Link from 'next/link';
import { BLOCK_CODES } from '@/config/topics';
import type { HomeReview } from '@/lib/home/load.server';
import { pluralKey } from '@/lib/home/text';
import type { Translate } from '@/lib/home/types';
import type { Lang } from '@/lib/i18n/config';
import { BookmarkIcon, ChevronRightIcon, NotebookPenIcon } from './icons';

function Row({ href, icon, iconClass, title, sub, count }: { href: string; icon: React.ReactNode; iconClass: string; title: string; sub: string; count: string | null }) {
  return (
    <li className="border-[#edecf3] not-first:border-t xl:min-h-[clamp(50px,7.4vh,60px)] xl:flex-auto">
      <Link
        href={href}
        className="group flex min-h-[90px] items-center gap-4 rounded-xl py-3 xl:h-full xl:min-h-0 xl:py-[clamp(2px,.6vh,6px)] transition hover:bg-[#faf9fe] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#6041ce] sm:gap-[17px]"
      >
        <span className={`grid size-[52px] shrink-0 place-items-center rounded-2xl xl:size-[clamp(38px,5.1vh,52px)] ${iconClass}`}>{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="mb-[5px] block text-[17.5px] xl:mb-[clamp(1px,.5vh,5px)] xl:text-[clamp(15.5px,1.75vh,17.5px)] leading-[1.23] font-[650] tracking-[-.35px]">{title}</span>
          {/* 16 px "strut": maketdagi kabi satr balandligi (small ichida joylashgan) */}
          <span className="block text-[16px] max-sm:line-clamp-2 sm:truncate xl:text-[clamp(12px,1.9vh,16px)]" title={sub}>
            <small className="text-[14px] font-[470] tracking-[-.2px] text-[#6c6b83]">{sub}</small>
          </span>
        </span>
        {count && <span className="shrink-0 text-[14px] font-[560] text-[#67637d]">{count}</span>}
        <ChevronRightIcon size={20} stroke={2} className="shrink-0 text-[#8c89a2] transition group-hover:translate-x-0.5" />
      </Link>
    </li>
  );
}

/** "Takrorlash uchun": xatolar daftari (/mistakes) va saqlangan savollar (/saved), sonlar va mavzular haqiqiy ma'lumotdan. */
export function ReviewCard({ review, t, lang }: { review: HomeReview; t: Translate; lang: Lang }) {
  const q = (n: number) => t(`home.q${pluralKey(lang, n)}`, { n });
  const { mistakes, saved } = review;
  const blockCode = mistakes.topBlockId ? BLOCK_CODES[mistakes.topBlockId - 1] : undefined;

  const mistakesSub =
    mistakes.count > 0 && blockCode ? t('home.mistakesSub', { block: t(`blocks.${blockCode}`), n: q(mistakes.topBlockCount) }) : t('home.mistakesNone');
  const savedSub = saved.count > 0 && saved.lastTopicName ? t('home.savedSub', { topic: saved.lastTopicName }) : t('home.savedNone');

  return (
    <section
      aria-labelledby="home-review-title"
      className="rounded-3xl border border-[#e7e7f0] bg-white px-5 pt-6 pb-3 shadow-[0_4px_14px_-9px_#28224f18,0_2px_3px_-2px_#28224f08] sm:px-7 sm:pt-[25px] xl:flex xl:min-h-0 xl:flex-col xl:pt-[clamp(12px,2.5vh,25px)] xl:pb-[clamp(4px,.8vh,12px)]"
    >
      <h2 id="home-review-title" className="mb-3 text-[23px] leading-[1.23] xl:mb-[clamp(2px,.8vh,12px)] xl:text-[clamp(19px,2.3vh,23px)] font-[680] tracking-[-.8px]">
        {t('home.reviewTitle')}
      </h2>
      <ul className="xl:flex xl:flex-auto xl:flex-col">
        <Row
          href="/mistakes"
          icon={<NotebookPenIcon size={25} />}
          iconClass="bg-[#fff0e9] text-[#dd5b37]"
          title={t('mistakes.title')}
          sub={mistakesSub}
          count={mistakes.count > 0 ? q(mistakes.count) : null}
        />
        <Row
          href="/saved"
          icon={<BookmarkIcon size={25} />}
          iconClass="bg-[#eaf0ff] text-[#4b63d8]"
          title={t('saved.title')}
          sub={savedSub}
          count={saved.count > 0 ? q(saved.count) : null}
        />
      </ul>
    </section>
  );
}
