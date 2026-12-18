import Link from 'next/link';
import { PageShell } from '@/components/page-shell';
import { PageMain, btnPrimary, card } from '@/components/panel/ui';
import { getI18n } from '@/lib/i18n/server';

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <PageShell minimal fit>
      <PageMain className="max-w-[640px] justify-center">
        <section className={`${card} flex flex-col items-start gap-4 p-[clamp(20px,4vh,40px)]`}>
          <h1 className="text-[clamp(26px,4vh,36px)] leading-[1.15] font-[700] tracking-[-1.4px] text-[#1e1b39]">{t('errors.notFoundTitle')}</h1>
          <p className="text-[17px] leading-[1.55] font-[480] text-[#64617c]">{t('errors.notFoundLead')}</p>
          <Link href="/" className={btnPrimary('min-h-12 px-6')}>
            {t('common.home')}
          </Link>
        </section>
      </PageMain>
    </PageShell>
  );
}
