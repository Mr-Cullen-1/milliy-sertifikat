import Link from 'next/link';
import { Suspense } from 'react';
import { Art } from '@/components/art';
import { PageShell } from '@/components/page-shell';
import { PageSkeleton } from '@/components/page-skeleton';
import { ArrowLeftIcon, ChevronRightIcon, ClockIcon, ListChecksIcon, TrophyIcon } from '@/components/panel/icons';
import { PageHead, PageMain, card, cardSoft } from '@/components/panel/ui';
import { mathFormatV1 } from '@/config/exam-format.math-v1';
import { getI18n } from '@/lib/i18n/server';
import { getParticipant } from '@/lib/participant.server';
import { StartForm } from './start-form';

const total = mathFormatV1.sections.reduce((n, s) => n + (s.to - s.from + 1), 0);
const maxScore = mathFormatV1.scoring.scale[mathFormatV1.scoring.scale.length - 1][1];

async function StartPageContent({ searchParams }: PageProps<'/start'>) {
  const [{ t }, participant, params] = await Promise.all([getI18n(), getParticipant(), searchParams]);
  const next = typeof params.next === 'string' ? params.next : '/exams';
  // Profilni tahrirlash: faqat tizimga kirgan ishtirokchi uchun
  const edit = params.edit === '1' && !!participant;
  const defaults = { fullName: participant?.fullName ?? '', phone: participant?.phone ?? '', grade: participant?.grade ?? '' };

  if (edit) {
    return (
      <PageShell active={null}>
        <PageMain className="max-w-[1260px]">
          <nav aria-label="breadcrumb" className="flex items-center gap-2 text-[15px] text-[#6c6b83]">
            <Link href="/profile" className="inline-flex min-h-11 items-center gap-2 rounded-lg hover:text-[#1e1b39] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6041ce]">
              <ArrowLeftIcon size={16} />
              {t('start.profileCrumb')}
            </Link>
            <ChevronRightIcon size={14} />
            <span aria-current="page" className="font-[560] text-[#52496d]">
              {t('start.editCrumb')}
            </span>
          </nav>
          <PageHead title={t('start.editHeading')} lead={t('start.editSub')} />
          <StartForm defaults={defaults} next={next} edit />
        </PageMain>
      </PageShell>
    );
  }

  const stats = [
    { Icon: ListChecksIcon, text: t('start.statQuestions', { n: total }) },
    { Icon: ClockIcon, text: t('start.statMinutes', { n: mathFormatV1.durationMin }) },
    { Icon: TrophyIcon, text: t('start.statPoints', { n: maxScore }) },
  ];
  const [brand, sub] = t('common.appName').split(' · ');

  return (
    <PageShell minimal fit>
      <main id="main" className="mx-auto flex w-full max-w-[1260px] flex-1 items-center page-x py-[clamp(14px,3vh,40px)]">
        <div className="grid w-full gap-[clamp(12px,2.2vh,24px)] lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:items-stretch lg:gap-6">
          {/* Forma oldinda (mobilda birinchi); maskot faqat shu yon panelda */}
          <section className={`${card} order-1 flex flex-col justify-center p-[clamp(18px,3.4vh,40px)] lg:order-2`} aria-label={t('start.formTitle')}>
            <h1 className="sr-only lg:hidden">{t("start.heroTitle")}</h1>
            <StartForm defaults={defaults} next={next} edit={false} />
          </section>
          <aside className={`${cardSoft} relative order-2 hidden flex-col overflow-hidden p-[clamp(22px,4.4vh,48px)] lg:order-1 lg:flex`}>
            <span className="inline-flex w-fit items-center gap-2 rounded-[11px] bg-white px-3.5 py-2 text-[14.5px] font-[620] text-[#5332bc]">
              {brand}
              {sub && <span className="opacity-60">·</span>}
              {sub}
            </span>
            <h1 className="mt-[clamp(12px,3vh,32px)] text-[clamp(32px,5.4vh,52px)] leading-[1.1] font-[700] tracking-[-2px] text-[#1e1b39]">{t('start.heroTitle')}</h1>
            <p className="mt-4 max-w-[520px] text-[clamp(15px,2vh,18px)] leading-[1.55] font-[480] text-[#52496d]">{t('start.heroLead')}</p>
            <ul className="mt-[clamp(14px,3vh,28px)] flex flex-wrap gap-3">
              {stats.map(({ Icon, text }) => (
                <li key={text} className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-[15px] font-[600] text-[#5332bc]">
                  <Icon size={17} />
                  {text}
                </li>
              ))}
            </ul>
            <div className="mt-auto flex flex-1 items-end justify-center pt-4">
              <Art name="mascot-books" width={241} priority className="h-auto w-[clamp(150px,27vh,260px)] drop-shadow-[0_10px_14px_rgba(38,24,110,0.14)]" />
            </div>
          </aside>
        </div>
      </main>
    </PageShell>
  );
}

// Kontent URL ma'lumotiga (params/searchParams) bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function StartPage(props: Parameters<typeof StartPageContent>[0]) {
  return (
    <Suspense fallback={<PageSkeleton minimal />}>
      <StartPageContent {...props} />
    </Suspense>
  );
}
