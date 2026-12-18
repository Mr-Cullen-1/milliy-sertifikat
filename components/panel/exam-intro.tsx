import Link from 'next/link';
import { startAttemptAction } from '@/app/attempts/actions';
import { Art } from '@/components/art';
import { GraduationCapIcon } from '@/components/home/icons';
import { AlertIcon, ArrowLeftIcon, ArrowRightIcon, CalculatorIcon, CheckCircleIcon, ChevronRightIcon, ClockIcon, ListChecksIcon, LockIcon, TrophyIcon } from '@/components/panel/icons';
import { PageMain, btnPrimary, card, focusRing } from '@/components/panel/ui';
import { mathFormatV1 } from '@/config/exam-format.math-v1';
import type { Translate } from '@/lib/home/types';

const count = (type: 'y1' | 'y2' | 'o') => mathFormatV1.sections.filter((s) => s.type === type).reduce((n, s) => n + (s.to - s.from + 1), 0);
const total = mathFormatV1.sections.reduce((n, s) => n + (s.to - s.from + 1), 0);
const maxScore = mathFormatV1.scoring.scale[mathFormatV1.scoring.scale.length - 1][1];

/** /exams/[examId]: variant tavsifi, qoidalar va imtihon tuzilishi. "Boshlash" faqat mavjud server amali bilan (ko'rish yangi urinish yaratmaydi). */
export function ExamIntro({ examId, title, minutes, t }: { examId: string; title: string; minutes: number; t: Translate }) {
  const [brand, sub] = t('common.appName').split(' · ');
  const rules = [
    { Icon: CalculatorIcon, tone: 'bg-[#fff0e6] text-[#c2570c]', title: t('intro.calcTitle'), text: t('intro.calcText') },
    { Icon: ClockIcon, tone: 'bg-[#f0ebff] text-[#6041ce]', title: t('intro.timeTitle'), text: t('intro.timeText') },
    { Icon: CheckCircleIcon, tone: 'bg-[#e8f8f1] text-[#137b5d]', title: t('intro.saveTitle'), text: t('intro.saveText') },
    { Icon: LockIcon, tone: 'bg-[#eaf0ff] text-[#4b63d8]', title: t('intro.checkTitle'), text: t('intro.checkText') },
  ];
  const structure = [
    { label: t('intro.y1Label'), n: count('y1') },
    { label: t('intro.y2Label'), n: count('y2') },
    { label: t('intro.oLabel'), n: count('o') },
  ];
  return (
      <PageMain>
        <nav aria-label="breadcrumb" className="flex items-center gap-2 text-[15px] text-[#6c6b83]">
          <Link href="/exams" className={`flex items-center gap-2 rounded hover:text-[#1e1b39] ${focusRing}`}>
            <ArrowLeftIcon size={17} />
            {t('nav.exams')}
          </Link>
          <ChevronRightIcon size={15} />
          <span aria-current="page" className="font-[560] text-[#4d4a68]">
            {title}
          </span>
        </nav>

        <section className="relative isolate overflow-hidden rounded-3xl border border-[#e4defe] bg-[linear-gradient(106deg,#f0edff_0%,#ebe6ff_55%,#e5deff_100%)] px-5 py-[clamp(16px,3.4vh,34px)] sm:px-[clamp(24px,3.6vw,56px)]">
          <div aria-hidden className="pointer-events-none absolute top-1/2 right-[clamp(8px,6vw,110px)] -z-10 hidden -translate-y-1/2 items-center sm:flex">
            <span className="absolute left-1/2 size-[clamp(150px,26vh,260px)] -translate-x-1/2 rounded-full bg-white/35" />
            <Art name="trophy" width={150} className="relative h-[clamp(110px,20vh,200px)] w-auto drop-shadow-[0_12px_10px_rgba(102,79,148,0.25)]" />
          </div>
          <p className="inline-flex items-center gap-2 rounded-[10px] bg-white/85 px-3 py-1.5 text-[14px] font-[620] text-[#5b3fb6]">
            <GraduationCapIcon size={18} />
            {brand}
            {sub && (
              <>
                <span aria-hidden className="opacity-55">·</span>
                {sub}
              </>
            )}
          </p>
          <h1 className="mt-3 text-[clamp(30px,5.2vh,46px)] leading-[1.1] font-[700] tracking-[-1.8px]">{title}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-7 gap-y-2 text-[16px] text-[#52496d]">
            <span className="flex items-center gap-2">
              <ListChecksIcon size={19} />
              {t('intro.tasksPill', { n: total })}
            </span>
            <span className="flex items-center gap-2">
              <ClockIcon size={19} />
              {t('intro.minutesPill', { minutes })}
            </span>
            <span className="flex items-center gap-2">
              <TrophyIcon size={19} />
              {t('intro.scale', { n: maxScore })}
            </span>
          </p>
        </section>

        <div className="grid grid-cols-1 gap-[clamp(12px,2.4vh,24px)] lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-6">
          <section aria-labelledby="intro-before" className={`${card} p-5 sm:p-[clamp(20px,3.2vh,34px)]`}>
            <h2 id="intro-before" className="text-[clamp(20px,2.6vh,25px)] font-[680] tracking-[-.7px]">
              {t('intro.beforeTitle')}
            </h2>
            <ul className="mt-[clamp(8px,2vh,18px)] flex flex-col">
              {rules.map(({ Icon, tone, title, text }) => (
                <li key={title} className="flex items-start gap-4 border-[#eceaf4] py-[clamp(10px,1.9vh,18px)] not-first:border-t">
                  <span className={`grid size-[clamp(42px,5.2vh,52px)] shrink-0 place-items-center rounded-2xl ${tone}`}>
                    <Icon size={24} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[clamp(16px,2.1vh,19px)] leading-snug font-[640] tracking-[-.3px]">{title}</h3>
                    <p className="mt-1 text-[clamp(14px,1.8vh,16.5px)] leading-[1.45] text-[#64617c]">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="intro-structure" className={`${card} flex flex-col p-5 sm:p-[clamp(20px,3.2vh,34px)]`}>
            <h2 id="intro-structure" className="text-[clamp(20px,2.6vh,25px)] font-[680] tracking-[-.7px]">
              {t('intro.structureTitle')}
            </h2>
            <dl className="mt-[clamp(8px,2vh,18px)] flex flex-col gap-[clamp(10px,2.2vh,22px)] border-b border-[#eceaf4] pb-[clamp(14px,2.6vh,26px)] text-[16.5px]">
              {structure.map((s) => (
                <div key={s.label} className="flex items-baseline justify-between gap-4">
                  <dt className="text-[#64617c]">{s.label}</dt>
                  <dd className="font-[660] tabular-nums">{t('intro.count', { n: s.n })}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-[clamp(14px,2.6vh,26px)] flex items-start gap-3 rounded-2xl bg-[#fff1e7] px-4 py-3.5 text-[15.5px] leading-snug text-[#a14409]">
              <AlertIcon size={22} className="mt-px text-[#c2570c]" />
              {t('intro.timerWarn', { minutes })}
            </p>
            <form action={startAttemptAction.bind(null, examId)} className="mt-[clamp(14px,2.4vh,24px)]">
              <button type="submit" className={btnPrimary('w-full !min-h-[clamp(48px,6.2vh,58px)] !text-[17px]')}>
                {t('intro.start')}
                <ArrowRightIcon size={20} />
              </button>
            </form>
            <Link href="/exams" className={`mt-4 self-center rounded px-2 py-1.5 text-[16px] font-[620] text-[#5a36cb] hover:underline ${focusRing}`}>
              {t('intro.backToList')}
            </Link>
          </section>
        </div>
      </PageMain>
  );
}
