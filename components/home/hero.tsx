import Image from 'next/image';
import Link from 'next/link';
import { BLOCK_CODES } from '@/config/topics';
import type { HomePractice } from '@/lib/home/load.server';
import { bold, pluralKey } from '@/lib/home/text';
import { firstName } from '@/lib/home/name';
import type { Translate } from '@/lib/home/types';
import type { Lang } from '@/lib/i18n/config';
import { elementLabelKey } from '@/lib/practice/config';
import { ArrowRightIcon, GraduationCapIcon, Sparkle } from './icons';
import { Rich } from './rich';

const SEGMENTS = 10;

/** Maketdagi geometrik bezak (to'r, shar, uchburchak, kub, π va x², yulduzchalar). Dekorativ; faqat md dan kattada. */
function HeroArt() {
  return (
    <div aria-hidden className="pointer-events-none absolute top-0 right-0 -z-10 hidden h-full w-[432px] md:block xl:top-auto xl:bottom-0 xl:h-[var(--hh)] xl:w-[calc(var(--hh)*1.4257)] @max-[800px]:-right-[60px]">
      <svg width="432" height="303" viewBox="0 0 432 303" className="block h-full w-full">
        <defs>
          <pattern id="hm-gr" width="29" height="29" patternUnits="userSpaceOnUse">
            <path d="M0 29V0H29" fill="none" stroke="white" strokeWidth="1.5" />
          </pattern>
          <linearGradient id="hm-vis">
            <stop stopColor="black" />
            <stop offset=".65" stopColor="white" />
          </linearGradient>
          <mask id="hm-ma">
            <rect width="432" height="303" fill="url(#hm-vis)" />
          </mask>
          <radialGradient id="hm-ball" cx=".42" cy=".35" r=".68">
            <stop stopColor="#fff" stopOpacity=".92" />
            <stop offset="1" stopColor="#cfc2fc" stopOpacity=".78" />
          </radialGradient>
        </defs>
        <rect width="432" height="303" fill="url(#hm-gr)" opacity=".7" mask="url(#hm-ma)" />
        <circle cx="235" cy="166" r="130" fill="url(#hm-ball)" />
        <circle cx="235" cy="166" r="146" stroke="white" strokeOpacity=".74" fill="none" strokeWidth="1.7" />
        <g fill="none" stroke="#9982de" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" opacity=".74">
          <path d="M54 74L106 87L90 38Z M62 65L70 72L63 77" />
          <path d="M355 232L385 216L408 238L376 254Z M355 232L352 198L384 183L385 216M384 183L407 203L408 238M407 203L375 219L352 198M375 219L376 254" strokeWidth="1.9" />
        </g>
        <ellipse cx="232" cy="281" rx="95" ry="10" fill="#7051cb" opacity=".11" />
      </svg>
      <span className="absolute top-[16.2%] left-[86.6%] rotate-12 font-[Georgia,serif] text-[31px] leading-[normal] text-[#a28ae9] italic">π</span>
      <span className="absolute top-[64.4%] left-[10.9%] -rotate-12 font-[Georgia,serif] text-[27px] leading-[normal] text-[#a28ae9] italic">x²</span>
      <Sparkle size={22} color="#ffac45" className="absolute" style={{ left: '25.7%', top: '52.5%' }} />
      <Sparkle size={14} color="#9272ec" className="absolute" style={{ left: '77.3%', top: '51.8%' }} />
      <Sparkle size={24} color="#ffba44" className="absolute" style={{ left: '84.7%', top: '38.3%' }} />
      <Sparkle size={14} color="#a48ee8" className="absolute" style={{ left: '19%', top: '83.8%' }} />
    </div>
  );
}

function practiceTopic(p: HomePractice, t: Translate): string {
  return p.topic.kind === 'element' ? t(elementLabelKey(p.topic.code)) : t(`blocks.${BLOCK_CODES[p.topic.blockId - 1] ?? 'sonlar'}`);
}

/** Asosiy banner: oxirgi tugallanmagan mashqni davom ettirish; mashq bo'lmasa mavzu tanlashga yo'naltiradi. */
export function Hero({ fullName, practice, t, lang }: { fullName: string; practice: HomePractice | null; t: Translate; lang: Lang }) {
  const name = firstName(fullName);
  let body: string;
  let cta: { href: string; label: string };
  let progress: { answered: number; total: number } | null = null;

  if (practice) {
    const topic = bold(practiceTopic(practice, t));
    const left = practice.total - practice.answered;
    progress = { answered: practice.answered, total: practice.total };
    if (left > 0) {
      const leftText = bold(t(`home.q${pluralKey(lang, left)}`, { n: left }));
      body = t('home.practiceLeft', { topic, left: leftText });
      cta = { href: `/practice/${practice.id}`, label: t('home.practiceContinue') };
    } else {
      body = t('home.practiceAnswered', { topic });
      cta = { href: `/practice/${practice.id}`, label: t('home.practiceFinish') };
    }
  } else {
    body = t('home.practiceNone');
    cta = { href: '/practice', label: t('home.practicePick') };
  }

  const pct = progress ? Math.round((progress.answered / progress.total) * 100) : 0;
  const filled = progress ? Math.round((progress.answered / progress.total) * SEGMENTS) : 0;
  const [brand, sub] = t('common.appName').split(' · ');

  return (
    <section
      aria-labelledby="home-hero-title"
      className="@container relative isolate min-h-[303px] overflow-hidden rounded-3xl xl:min-h-0 border border-[#e4defe] bg-[linear-gradient(106deg,#f0edff_0%,#ebe6ff_49%,#e5deff_100%)] px-5 py-6 shadow-[0_4px_14px_-9px_#28224f18,0_2px_3px_-2px_#28224f08] sm:px-[39px] sm:py-[33px] xl:py-[clamp(12px,2.6vh,33px)]"
    >
      <HeroArt />
      <Image
        src="/art/mascot-pencil.png"
        alt=""
        width={204}
        height={235}
        sizes="(min-width: 768px) 204px, 84px"
        priority
        draggable={false}
        className="pointer-events-none float-right mb-2 ml-3 h-auto w-[84px] select-none [filter:drop-shadow(0_14px_9px_#5133ab21)] md:absolute md:right-[93px] md:bottom-[19px] md:z-[-1] md:float-none md:m-0 md:w-[204px] xl:right-[calc(var(--hh)*.307)] xl:bottom-[calc(var(--hh)*.0627)] xl:w-[calc(var(--hh)*.6733)] @max-[800px]:md:right-10 @max-[800px]:md:w-[170px] @max-[800px]:xl:right-[calc(var(--hh)*.132)] @max-[800px]:xl:w-[calc(var(--hh)*.561)]"
      />

      <div className="mb-3.5 flex flex-wrap items-center gap-x-2 text-[14.5px] xl:mb-[clamp(6px,1.4vh,14px)] font-[620] text-[#6044b9]">
        <GraduationCapIcon size={21} className="shrink-0" />
        <span>{brand}</span>
        {sub && (
          <>
            <span aria-hidden className="opacity-55">·</span>
            <span>{sub}</span>
          </>
        )}
      </div>

      <h1 id="home-hero-title" className="text-[32px] leading-[1.23] font-[680] tracking-[-1.5px] line-clamp-2 text-[#1e1b39] [overflow-wrap:anywhere] sm:text-[42px] sm:tracking-[-1.95px] xl:text-[clamp(28px,4.15vh,42px)] md:max-w-[440px] @max-[800px]:md:max-w-[340px]" title={name}>
        {t('home.greet', { name })}
      </h1>
      <p className="mt-[9px] max-w-[340px] text-[16px] leading-[1.55] tracking-[-.45px] text-[#50496d] sm:text-[18px] xl:mt-[clamp(4px,.9vh,9px)] xl:text-[clamp(15px,1.78vh,18px)]">
        <Rich text={body} boldClassName="font-[680] text-[#3f365e]" nowrapUnder={24} />
      </p>

      <div className="mt-[22px] flex clear-both flex-col items-stretch gap-4 sm:mt-[29px] sm:flex-row sm:items-center sm:gap-[26px] xl:mt-[clamp(8px,2.6vh,29px)]">
        <Link
          href={cta.href}
          className="inline-flex h-[50px] items-center justify-center gap-3.5 rounded-[14px] bg-[linear-gradient(175deg,#ff6732,#f44b18)] px-[22px] text-[16px] xl:h-[clamp(40px,4.9vh,50px)] font-[640] tracking-[-.35px] whitespace-nowrap text-white shadow-[0_3px_0_#d54412,0_9px_17px_-10px_#d1401499] transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6041ce] active:translate-y-px active:shadow-[0_2px_0_#d54412]"
        >
          {cta.label}
          <ArrowRightIcon size={20} />
        </Link>
        {progress && (
          <div className="w-full sm:w-[176px]">
            <div className="flex items-center justify-between text-[13.5px] text-[#665c85]">
              <b className="font-[650] text-[#4c378f]">{t('home.progressText', { a: progress.answered, b: progress.total })}</b>
              <span>{pct}%</span>
            </div>
            <div
              role="progressbar"
              aria-label={t('home.progressAria', { a: progress.answered, b: progress.total })}
              aria-valuemin={0}
              aria-valuemax={progress.total}
              aria-valuenow={progress.answered}
              className="mt-1.5 flex gap-1"
            >
              {Array.from({ length: SEGMENTS }, (_, i) => (
                <span key={i} className={`h-[7px] flex-1 rounded-[3px] sm:w-3.5 sm:flex-none ${i < filled ? 'bg-[#7650df]' : 'bg-[#d6d0ef]'}`} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
