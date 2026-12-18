import Image from 'next/image';

const card = 'animate-pulse rounded-3xl border border-[#e7e7f0] bg-white';

/**
 * Yuklanish holati (Suspense fallback): haqiqiy sahifa bilan bir xil o'lcham va tartib, shuning uchun ma'lumot kelganda kartalar joyi sakramaydi.
 * Matnsiz (til cookie'si kontent ichida o'qiladi); ekran o'qish dasturiga aria-busy beriladi.
 */
export function HomeSkeleton() {
  return (
    <div aria-busy="true" className="home-root flex min-h-dvh flex-col bg-[#f6f7fb] xl:h-dvh xl:min-h-[640px]">
      <div className="border-b border-[#e7e7f0] bg-white">
        <div className="mx-auto flex h-16 w-full max-w-[2200px] items-center justify-between gap-3 page-x lg:h-[clamp(60px,8.7vh,88px)]">
          <span className="flex items-center gap-2.5">
            <Image src="/brand/aplus-mock-icon.png" alt="" width={48} height={48} className="size-10 lg:size-12" />
            <span className="text-[22px] font-[785] tracking-[-1.1px] lg:text-[27px] lg:tracking-[-1.35px]">A+ Mock</span>
          </span>
          <span className="size-[41px] animate-pulse rounded-full bg-[#ebe6ff]" />
        </div>
      </div>
      <div className="mx-auto mt-5 grid w-full max-w-[2200px] flex-1 grid-cols-1 content-start gap-4 page-x lg:mt-[35px] lg:gap-6 xl:mt-[clamp(12px,2.6vh,35px)] xl:min-h-0 xl:grid-cols-[minmax(0,1fr)_clamp(445px,25vw,520px)] xl:grid-rows-[minmax(min-content,1.58fr)_minmax(min-content,1fr)_minmax(min-content,1.5fr)] xl:content-stretch xl:gap-x-[26px] xl:gap-y-[var(--gap)]">
        <div className={`${card} min-h-[303px] bg-[#ebe6ff]/60 xl:col-start-1 xl:min-h-0 xl:row-start-1`} />
        <div className={`${card} min-h-[303px] xl:col-start-2 xl:row-start-1 xl:min-h-0`} />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-[22px] xl:col-start-1 xl:row-start-2 xl:min-h-0">
          <div className={`${card} min-h-[176px] xl:min-h-0`} />
          <div className={`${card} min-h-[176px] xl:min-h-0`} />
        </div>
        <div className={`${card} min-h-[267px] xl:col-start-1 xl:row-start-3 xl:min-h-0`} />
        <div className={`${card} min-h-[420px] xl:col-start-2 xl:row-span-2 xl:row-start-2 xl:min-h-0`} />
      </div>
      <div className="mx-auto mt-[30px] w-full max-w-[2200px] page-x xl:mt-[clamp(9px,2.4vh,30px)]">
        <div className="h-[58px] border-t border-[#e4e4ee] xl:h-[clamp(36px,7vh,58px)]" />
      </div>
    </div>
  );
}
