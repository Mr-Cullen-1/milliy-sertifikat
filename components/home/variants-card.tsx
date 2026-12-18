import Link from 'next/link';
import type { VariantChip, VariantsView } from '@/lib/home/derive';
import type { Translate } from '@/lib/home/types';
import { ArrowRightIcon, CheckIcon, ChevronRightIcon, FileTextIcon } from './icons';

function chipClass(c: VariantChip): string {
  const base =
    'relative grid h-[54px] place-items-center xl:h-[clamp(40px,5.3vh,54px)] rounded-[15px] border-[1.4px] bg-[#f7f7fb] text-[20px] font-[660] transition hover:-translate-y-px hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6041ce]';
  if (c.done && c.current) return `${base} border-[1.8px] border-[#8764ed] bg-[#e8f8f1] text-[#137b5d]`;
  if (c.done) return `${base} border-[#c4ebdc] bg-[#e8f8f1] text-[#137b5d]`;
  if (c.current) return `${base} border-[1.8px] border-[#8764ed] bg-[#f4f0ff] text-[#6340cc]`;
  return `${base} border-[#e7e7f0] text-[#85829a]`;
}

/** Har bir variantning holati ekran o'qish dasturi uchun matn bilan ham aytiladi (rangga tayanmaydi). */
function stateText(c: VariantChip, t: Translate): string {
  const parts: string[] = [];
  if (c.done) parts.push(t('home.stateDone'));
  if (c.inProgress) parts.push(t('home.stateInProgress'));
  else if (c.current) parts.push(t('home.stateNext'));
  if (parts.length === 0) parts.push(t('home.stateOpen'));
  return parts.join(', ');
}

/** O'ng yuqori karta: shu o'quvchiga ochiq variantlar, topshirilganlar yashil ✓, joriy tanlov binafsha. */
export function VariantsCard({ variants, t }: { variants: VariantsView; t: Translate }) {
  const { visible, doneCount, total, action } = variants;
  return (
    <section
      aria-labelledby="home-variants-title"
      className="flex min-h-[303px] flex-col justify-between gap-5 rounded-3xl border border-[#e7e7f0] bg-white px-5 py-6 shadow-[0_4px_14px_-9px_#28224f18,0_2px_3px_-2px_#28224f08] sm:px-[29px] sm:py-[27px] xl:min-h-0 xl:gap-[clamp(6px,1.6vh,20px)] xl:py-[clamp(14px,2.7vh,27px)]"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="home-variants-title" className="text-[22px] leading-[1.23] font-[680] tracking-[-.8px]">
          {t('home.variantsTitle')}
        </h2>
        <Link href="/exams" className="-my-2 inline-flex items-center gap-1.5 rounded py-2 text-[14px] font-[620] text-[#5a36cb] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6041ce]">
          {t('home.all')}
          <ChevronRightIcon size={16} />
        </Link>
      </div>

      {total === 0 ? (
        <p className="text-[15px] font-[500] text-[#64617c]">{t('home.variantsEmpty')}</p>
      ) : (
        <>
          <p className="flex items-baseline gap-2.5 text-[15px] font-[500] text-[#64617c]">
            <strong className="text-[31px] leading-[1.2] xl:text-[clamp(25px,3.1vh,31px)] font-[720] tracking-[-1.6px] text-[#1e1b39]">
              {doneCount} <em className="text-[23px] font-[560] tracking-[-.7px] text-[#807d97] not-italic">/ {total}</em>
            </strong>
            {t('home.variantsDone')}
          </p>
          <ul className="my-px mb-[3px] grid grid-cols-6 gap-2 sm:gap-[11px]">
            {visible.map((c) => (
              <li key={c.examId}>
                <Link href={c.href} aria-current={c.current ? 'true' : undefined} aria-label={`${c.title}: ${stateText(c, t)}`} title={c.title} className={`${chipClass(c)} w-full`}>
                  {c.label}
                  {c.done && (
                    <i aria-hidden className="absolute -top-1.5 -right-[5px] grid size-[21px] place-items-center rounded-full border-2 border-white bg-[#1da87b] text-white not-italic">
                      <CheckIcon size={12} />
                    </i>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      {action && (
        <Link
          href={action.href}
          className="flex h-[51px] items-center justify-between gap-3 rounded-[14px] xl:h-[clamp(40px,5vh,51px)] bg-[#f3efff] px-4 text-[15px] font-[610] text-[#5332bc] transition hover:bg-[#ece6ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6041ce]"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <FileTextIcon size={19} />
            <span className="truncate">{action.label}</span>
          </span>
          <ArrowRightIcon size={19} stroke={2.1} />
        </Link>
      )}
    </section>
  );
}
