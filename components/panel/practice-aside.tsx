import Link from 'next/link';
import { Art } from '@/components/art';
import { ArrowRightIcon, ChevronRightIcon, PlayIcon } from '@/components/panel/icons';
import { card, cardSoft, focusRing } from '@/components/panel/ui';
import type { Translate } from '@/lib/home/types';

export interface PracticeRowView {
  id: string;
  title: string;
  /** kichik belgi (mavzu kodi, masalan "3.1"); bo'lim bo'yicha mashqda bo'sh */
  code: string | null;
  modeName: string;
  dateText: string;
  questionCount: number;
  done: boolean;
  correct: number | null;
}

/** /practice o'ng ustuni: tugallanmagan mashqni davom ettirish (yangisidan ajratilgan) va oxirgi mashqlar. Ma'lumot yo'q bo'lsa mos blok yashiriladi. */
export function PracticeAside({ active, recent, t }: { active: PracticeRowView | null; recent: PracticeRowView[]; t: Translate }) {
  return (
    <>
      {active && (
        <section aria-label={t('practice.inProgress')} className={`${cardSoft} relative overflow-hidden p-[clamp(18px,2.6vh,30px)]`}>
          <span className="inline-flex items-center gap-1.5 rounded-[10px] bg-white px-3 py-1.5 text-[14px] font-[640] text-[#5332bc]">
            <PlayIcon size={15} />
            {t('practice.inProgress')}
          </span>
          <h2 className="mt-3 text-[clamp(22px,3vh,28px)] leading-tight font-[700] tracking-[-.9px] text-[#1e1b39]">{active.title}</h2>
          <p className="mt-1.5 text-[15.5px] font-[480] text-[#64617c]">
            {t('practice.questionsN', { n: active.questionCount })} · {active.modeName}
          </p>
          <Link
            href={`/practice/${active.id}`}
            className={`mt-[clamp(14px,3vh,30px)] inline-flex min-h-11 items-center gap-2 rounded-[13px] bg-white px-5 text-[15.5px] font-[640] text-[#5332bc] shadow-[0_2px_8px_-4px_#28224f30] hover:bg-[#faf9fe] ${focusRing}`}
          >
            {t('practice.resume')}
            <ArrowRightIcon size={17} />
          </Link>
          <Art name="books" width={110} className="pointer-events-none absolute right-5 bottom-4 hidden h-auto w-[clamp(80px,10vh,120px)] sm:block" />
        </section>
      )}

      <section aria-label={t('practice.recent')} className={`${card} flex min-w-0 flex-col p-[clamp(18px,2.6vh,30px)] xl:min-h-0 xl:overflow-hidden`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[clamp(20px,2.6vh,25px)] leading-tight font-[680] tracking-[-.8px] text-[#1e1b39]">{t('practice.recent')}</h2>
          {recent.length > 0 && <span className="rounded-[10px] bg-[#f1f0f7] px-3 py-1 text-[14px] font-[620] text-[#6c6b83]">{t('practice.recentCount', { n: recent.length })}</span>}
        </div>
        {recent.length === 0 ? (
          <p className="mt-3 text-[15.5px] font-[500] text-[#64617c]">{t('practice.noneYet')}</p>
        ) : (
          <ul className="mt-2 flex min-h-0 flex-col divide-y divide-[#eeeef5] xl:overflow-y-auto">
            {recent.map((r) => (
              <li key={r.id}>
                <Link
                  href={r.done ? `/practice/${r.id}/result` : `/practice/${r.id}`}
                  className={`flex min-h-14 items-center gap-3.5 rounded-xl py-[clamp(8px,1.6vh,14px)] hover:bg-[#faf9fe] ${focusRing}`}
                >
                  {r.code && (
                    <span aria-hidden className="flex size-[46px] shrink-0 items-center justify-center rounded-[13px] bg-[#f0ebff] text-[14px] font-[700] text-[#5a36cb]">
                      {r.code}
                    </span>
                  )}
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[16.5px] font-[620] text-[#1e1b39]">{r.title}</span>
                    <span className="truncate text-[14px] font-[480] text-[#64617c]">
                      {r.modeName} · {r.dateText}
                    </span>
                  </span>
                  <span className={`shrink-0 text-[15.5px] font-[650] tabular-nums ${r.done ? 'text-[#1e1b39]' : 'text-[#5332bc]'}`}>
                    {r.done ? `${r.correct ?? 0} / ${r.questionCount}` : t('practice.resume')}
                  </span>
                  <ChevronRightIcon size={17} className="shrink-0 text-[#6c6b83]" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
