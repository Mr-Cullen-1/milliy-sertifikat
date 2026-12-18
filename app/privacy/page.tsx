import { PageShell } from '@/components/page-shell';
import { BackLink } from '@/components/panel/back-link';
import { ArrowLeftIcon, ChevronRightIcon, ShieldIcon } from '@/components/panel/icons';
import { PageMain, card, cardSoft, focusRing } from '@/components/panel/ui';
import { getI18n } from '@/lib/i18n/server';

const ITEMS = [1, 2, 3, 4, 5, 6] as const;

export default async function PrivacyPage() {
  const { t } = await getI18n();
  const title = (n: (typeof ITEMS)[number]) => t(`privacy.h${n}` as 'privacy.h1');
  const body = (n: (typeof ITEMS)[number]) => t(`privacy.p${n}` as 'privacy.p1');
  return (
    <PageShell minimal>
      <PageMain className="max-w-[1260px]">
        <nav aria-label="breadcrumb" className="flex items-center gap-2 text-[15px] text-[#6c6b83]">
          <BackLink fallbackHref="/start" className="inline-flex min-h-11 items-center gap-2 rounded-lg hover:text-[#1e1b39]">
            <ArrowLeftIcon size={16} />
            {t('privacy.back')}
          </BackLink>
          <ChevronRightIcon size={14} />
          <span aria-current="page" className="font-[560] text-[#52496d]">
            {t('privacy.title')}
          </span>
        </nav>

        <div className="grid gap-[clamp(12px,2.4vh,24px)] lg:grid-cols-[minmax(0,.4fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
          <div className="flex flex-col gap-[clamp(12px,2.4vh,24px)] lg:sticky lg:top-6">
            <section className={`${cardSoft} p-[clamp(18px,3vh,34px)]`}>
              <span className="flex size-12 items-center justify-center rounded-2xl bg-white/70 text-[#6041ce]">
                <ShieldIcon size={26} />
              </span>
              <h1 className="mt-[clamp(14px,3.4vh,40px)] text-[clamp(26px,3.7vh,36px)] leading-[1.15] font-[700] tracking-[-1.4px] text-[#1e1b39]">{t('privacy.title')}</h1>
              <p className="mt-2 text-[15.5px] font-[480] text-[#64617c]">{t('common.appName')}</p>
            </section>
            <nav aria-label={t('privacy.toc')} className={`${card} p-[clamp(14px,2.4vh,26px)]`}>
              <ol className="flex flex-col">
                {ITEMS.map((n) => (
                  <li key={n}>
                    <a href={`#p${n}`} className={`flex min-h-11 items-baseline gap-3 rounded-xl px-2 py-2 text-[16px] font-[520] text-[#1e1b39] hover:bg-[#f7f5ff] ${focusRing}`}>
                      <span className="w-6 text-[15px] font-[680] text-[#5332bc]">{String(n).padStart(2, '0')}</span>
                      {title(n)}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </div>

          <article className={`${card} flex flex-col p-[clamp(18px,3vh,34px)]`}>
            {ITEMS.map((n) => (
              <section key={n} id={`p${n}`} className="scroll-mt-6 border-b border-[#e7e7f0] py-[clamp(10px,1.6vh,20px)] first:pt-0 last:border-b-0 last:pb-0">
                <h2 className="text-[clamp(18px,2.4vh,22px)] font-[680] tracking-[-.6px] text-[#1e1b39]">{title(n)}</h2>
                <p className="mt-2 text-[clamp(15.5px,2vh,18px)] leading-[1.6] font-[480] text-[#52496d]">{body(n)}</p>
              </section>
            ))}
          </article>
        </div>
      </PageMain>
    </PageShell>
  );
}
