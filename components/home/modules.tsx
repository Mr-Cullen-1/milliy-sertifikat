import Image from 'next/image';
import Link from 'next/link';
import { ELEMENTS } from '@/config/elements';
import { mathFormatV1 } from '@/config/exam-format.math-v1';
import { BLOCK_CODES } from '@/config/topics';
import type { Translate } from '@/lib/home/types';
import { ArrowRightIcon, Sparkle } from './icons';

const questionCount = mathFormatV1.sections.reduce((n, s) => n + (s.to - s.from + 1), 0);

/** Bezak o'lchamlari kartaning (--mh) balandligiga mutanosib: karta past ekranda kichrayganda rasm qirqilmaydi. 176 px da maketdagi px bilan teng. */
const u = (px: number) => `calc(var(--mh) * ${(px / 176).toFixed(4)})`;

function Module({
  title,
  meta,
  link,
  href,
  glow,
  stars,
  image,
}: {
  title: string;
  meta: string;
  link: string;
  href: string;
  glow: string;
  stars: [string, string];
  image: { src: string; width: number; height: number; top: number; right: number; rotate: number };
}) {
  return (
    <section className="relative isolate min-h-[176px] overflow-hidden rounded-3xl border border-[#e7e7f0] bg-white px-5 py-6 sm:px-[26px] sm:py-[25px] xl:min-h-0 xl:py-[clamp(11px,2.2vh,25px)] shadow-[0_4px_14px_-9px_#28224f18,0_2px_3px_-2px_#28224f08] transition hover:shadow-[0_10px_24px_-14px_#28224f40]">
      <h3 className="text-[22px] leading-[1.23] font-[680] tracking-[-.6px] xl:text-[clamp(19px,2.2vh,22px)]">{title}</h3>
      <p className="mt-2 mb-[23px] text-[15px] text-[#6c687f] xl:mt-[clamp(2px,.8vh,8px)] xl:mb-[clamp(4px,1.5vh,23px)]">{meta}</p>
      {/* Butun karta bosiladigan (cho'ziladigan havola), nomi esa "Variant tanlash" kabi aniq */}
      <Link
        href={href}
        className="inline-flex items-center gap-[7px] text-[15.5px] font-[630] tracking-[-.3px] text-[#6041ce] after:absolute after:inset-0 after:z-10 after:rounded-3xl after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-4 focus-visible:after:outline-[#6041ce]"
      >
        {link}
        <ArrowRightIcon size={18} />
      </Link>
      <div aria-hidden className="pointer-events-none absolute top-0 right-0 -z-10 h-full w-[calc(var(--mh)*.8807)]">
        <span className="absolute rounded-full" style={{ background: glow, top: u(17), left: u(11), width: u(172), height: u(172) }} />
        <Sparkle size={19} color={stars[0]} className="absolute" style={{ left: u(20), top: u(40) }} />
        <Sparkle size={12} color={stars[1]} className="absolute" style={{ left: u(120), top: u(110) }} />
        <Image
          src={image.src}
          alt=""
          width={image.width}
          height={image.height}
          sizes={`${image.width}px`}
          draggable={false}
          className="absolute h-auto select-none [filter:drop-shadow(0_12px_8px_#664f9426)]"
          style={{ width: u(image.width), top: u(image.top), right: u(image.right), transform: `rotate(${image.rotate}deg)` }}
        />
      </div>
    </section>
  );
}

/** "Sinov imtihoni" (/exams) va "Mavzuli mashq" (/practice): savol soni va vaqt, bo'lim va mavzu soni konfiguratsiyadan. */
export function Modules({ t }: { t: Translate }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-[22px]">
      <Module
        title={t('home.examTitle')}
        meta={t('home.examMeta', { n: questionCount, minutes: mathFormatV1.durationMin })}
        link={t('home.examLink')}
        href="/exams"
        glow="#fff4df"
        stars={['#ffbc40', '#f7bc47']}
        image={{ src: '/art/trophy.png', width: 103, height: 112, top: 31, right: 22, rotate: 8 }}
      />
      <Module
        title={t('home.practiceTitle')}
        meta={t('home.practiceMeta', { blocks: BLOCK_CODES.length, topics: ELEMENTS.length })}
        link={t('home.practicePick')}
        href="/practice"
        glow="#f0ebff"
        stars={['#c5a1ff', '#9270e5']}
        image={{ src: '/art/books.png', width: 115, height: 94, top: 41, right: 20, rotate: 5 }}
      />
    </div>
  );
}
