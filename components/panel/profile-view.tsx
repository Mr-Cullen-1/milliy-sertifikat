import Link from 'next/link';
import type { ReactNode } from 'react';
import { Art } from '@/components/art';
import { PageShell } from '@/components/page-shell';
import { ArrowRightIcon, CalendarIcon, FileIcon, LockIcon, PencilIcon, PhoneIcon, ShieldIcon, KeyIcon, ChevronRightIcon, SparklesIcon } from '@/components/panel/icons';
import { LogoutRow } from '@/components/panel/logout-row';
import { PageHead, PageMain, Pill, btnOutline, btnPrimary, btnSoft, card, cardSoft, focusRing } from '@/components/panel/ui';
import { mathFormatV1 } from '@/config/exam-format.math-v1';
import { levelFor } from '@/lib/exam/levels';
import { formatScore } from '@/lib/format';
import { dateWithYear } from '@/lib/home/dates';

import type { Lang } from '@/lib/i18n/config';
import type { Translate } from '@/lib/home/types';
const LANG_NAME: Record<string, string> = { uz: "O'zbekcha", ru: 'Русский', kaa: 'Qaraqalpaqsha', en: 'English' };
const maxScore = mathFormatV1.scoring.scale[mathFormatV1.scoring.scale.length - 1][1];

const initials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : '')).toUpperCase();
};

/** Telefonning o'rtasini yashiradi (+998 •• ••• 42 18); format noma'lum bo'lsa oxirgi 4 raqamdan boshqasini. */
function maskPhone(phone: string): string {
  const m = /^\+?998(\d{2})(\d{3})(\d{2})(\d{2})$/.exec(phone.replace(/\s/g, ''));
  if (m) return `+998 •• ••• ${m[3]} ${m[4]}`;
  return phone.length > 4 ? `${'•'.repeat(phone.length - 4)}${phone.slice(-4)}` : phone;
}

function Row({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-4 border-t border-[#ececf4] py-[clamp(8px,1.6vh,16px)] first:border-t-0">
      <dt className="flex items-center gap-3 text-[15.5px] font-[480] text-[#64617c]">
        <span className="text-[#6c6b83]" aria-hidden>
          {icon}
        </span>
        {label}
      </dt>
      <dd className="text-right text-[16.5px] font-[640] break-words text-[#1e1b39]">{value}</dd>
    </div>
  );
}

export interface ProfileViewProps {
  t: Translate;
  lang: Lang;
  fullName: string;
  grade: string | null;
  phone: string | null;
  profileLang: string | null;
  createdAt: string | null;
  /** Topshirilgan imtihonlar ballari, yangidan eskiga */
  scores: number[];
  hasPassword: boolean;
}

/** /profile: ma'lumotlar, parol holati, chiqish va natijalar. */
export function ProfileView({ t, lang, fullName, grade, phone, profileLang, createdAt, scores, hasPassword }: ProfileViewProps) {
    const best = scores.length ? Math.max(...scores) : null;
  const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
  const bestLevel = best === null ? null : levelFor(best, mathFormatV1.scoring.levels);
    const since = createdAt ? dateWithYear(createdAt, lang) : '—';
  const outOf = (n: number | null) => (n === null ? '—' : `${formatScore(n, lang)} / ${maxScore}`);

  const stats: [string, string][] = [
    [t('profile.exams'), t('profile.nExams', { n: scores.length })],
    [t('profile.avg'), outOf(avg)],
    [t('profile.last'), outOf(scores[0] ?? null)],
  ];

  return (
    <PageShell active={null} fit fullName={fullName}>
      <PageMain>
        <PageHead
          title={t('profile.title')}
          lead={t('profile.subtitle')}
          action={
            <Link href="/start?edit=1" className={btnPrimary('min-h-12 px-5')}>
              <PencilIcon size={18} />
              {t('profile.editShort')}
            </Link>
          }
        />

        <div className="grid gap-[clamp(12px,2.4vh,24px)] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
          {/* Chap: ma'lumotlar, parol, chiqish */}
          <div className="flex flex-col gap-[clamp(12px,2.2vh,22px)]">
            <section className={`${card} p-[clamp(18px,3vh,36px)]`} aria-label={t('profile.details')}>
              <div className="flex items-center gap-4 pb-[clamp(10px,2vh,22px)]">
                <span className="flex size-[clamp(56px,8vh,76px)] shrink-0 items-center justify-center rounded-full bg-[#ebe6ff] text-[clamp(20px,3vh,28px)] font-[700] text-[#5332bc]" aria-hidden>
                  {initials(fullName)}
                </span>
                <div className="min-w-0">
                  <h2 className="text-[clamp(20px,2.8vh,26px)] leading-tight font-[680] tracking-[-.8px] break-words text-[#1e1b39]">{fullName}</h2>
                  {grade && (
                    <Pill tone="brand" className="mt-2">
                      {t(`grades.${grade as '9' | '10' | '11' | 'bitirgan'}`)}
                    </Pill>
                  )}
                </div>
              </div>
              <dl className="border-t border-[#ececf4]">
                <Row icon={<PhoneIcon size={19} />} label={t('profile.phone')} value={phone ? maskPhone(phone) : '—'} />
                <Row icon={<SparklesIcon size={19} />} label={t('profile.language')} value={LANG_NAME[profileLang ?? lang] ?? lang} />
                <Row icon={<CalendarIcon size={19} />} label={t('profile.since')} value={since} />
              </dl>
            </section>

            <section className={`${card} p-[clamp(18px,3vh,36px)]`} aria-label={t('profile.password')}>
              <div className="flex flex-wrap items-center justify-between gap-4 pb-[clamp(10px,2vh,20px)]">
                <div className="flex min-w-0 items-center gap-4">
                  <span className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${hasPassword ? 'bg-[#e8f8f1] text-[#137b5d]' : 'bg-[#fff3e6] text-[#b45309]'}`} aria-hidden>
                    <ShieldIcon size={24} />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-[18px] font-[680] text-[#1e1b39]">{t('profile.password')}</h2>
                    <p className={`text-[15.5px] font-[560] ${hasPassword ? 'text-[#137b5d]' : 'text-[#b45309]'}`}>{hasPassword ? t('profile.passwordSet') : t('profile.passwordNone')}</p>
                  </div>
                </div>
                <Link href="/start?edit=1" className={btnOutline('min-h-11 px-4')}>
                  <KeyIcon size={18} />
                  {hasPassword ? t('profile.changePassword') : t('profile.setPassword')}
                </Link>
              </div>
              {!hasPassword && <p className="pb-[clamp(10px,2vh,18px)] text-[15px] leading-[1.5] font-[480] text-[#64617c]">{t('profile.passwordNoneHint')}</p>}
              <div className="flex items-center justify-between gap-4 border-t border-[#ececf4] pt-[clamp(10px,2vh,18px)]">
                <span className="flex items-center gap-3 text-[15.5px] font-[480] text-[#64617c]">
                  <LockIcon size={19} aria-hidden />
                  {t('profile.accountData')}
                </span>
                <Link href="/privacy" className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg text-[15.5px] font-[640] text-[#5332bc] hover:underline ${focusRing}`}>
                  {t('start.consentMore')}
                  <ChevronRightIcon size={16} />
                </Link>
              </div>
            </section>

            <LogoutRow hasPassword={hasPassword} />
          </div>

          {/* O'ng: natijalar */}
          <div className="flex flex-col gap-[clamp(12px,2.2vh,22px)]">
            {best !== null && (
              <section className={`${cardSoft} relative flex items-center justify-between gap-4 overflow-hidden p-[clamp(18px,3vh,36px)]`} aria-label={t('profile.statsTitle')}>
                <div className="min-w-0">
                  <h2 className="text-[clamp(20px,2.8vh,26px)] font-[680] tracking-[-.8px] text-[#1e1b39]">{t('profile.statsTitle')}</h2>
                  <p className="mt-[clamp(10px,2.4vh,26px)] text-[15.5px] font-[480] text-[#52496d]">{t('profile.bestApprox')}</p>
                  <p className="mt-1 flex items-baseline gap-2">
                    <span className="text-[clamp(36px,6vh,56px)] leading-none font-[720] tracking-[-2px] text-[#1e1b39]">{formatScore(best, lang)}</span>
                    <span className="text-[clamp(16px,2.2vh,22px)] font-[560] text-[#6c6b83]">/ {maxScore}</span>
                  </p>
                  {bestLevel && (
                    <Pill tone="brand" className="mt-3 bg-white px-3 py-1.5 text-[14.5px]">
                      {t('result.levelBadge', { level: bestLevel })}
                    </Pill>
                  )}
                </div>
                <Art name="trophy" width={150} className="hidden h-auto w-[clamp(100px,16vh,160px)] shrink-0 drop-shadow-[0_8px_8px_rgba(38,24,110,0.16)] sm:block" />
              </section>
            )}

            <section className={`${card} p-[clamp(18px,3vh,36px)]`} aria-label={best === null ? t('profile.statsTitle') : undefined}>
              {best === null ? (
                <div className="flex flex-col items-start gap-4">
                  <h2 className="text-[clamp(20px,2.8vh,26px)] font-[680] tracking-[-.8px] text-[#1e1b39]">{t('profile.statsTitle')}</h2>
                  <p className="text-[16px] font-[500] text-[#52496d]">{t('profile.none')}</p>
                </div>
              ) : (
                <dl>
                  {stats.map(([k, v]) => (
                    <div key={k} className="flex min-h-12 items-center justify-between gap-4 border-t border-[#ececf4] py-[clamp(8px,1.6vh,14px)] first:border-t-0 first:pt-0">
                      <dt className="text-[15.5px] font-[480] text-[#64617c]">{k}</dt>
                      <dd className="text-[17px] font-[680] text-[#1e1b39]">{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <div className="mt-[clamp(10px,2vh,20px)] flex flex-col gap-3">
                {best !== null && (
                  <Link href="/history" className={btnSoft('min-h-12 w-full')}>
                    {t('profile.openHistory')}
                    <ArrowRightIcon size={17} />
                  </Link>
                )}
                <Link href="/exams" className={btnOutline('min-h-12 w-full')}>
                  <FileIcon size={18} />
                  {t('profile.pickExam')}
                </Link>
              </div>
            </section>
          </div>
        </div>
      </PageMain>
    </PageShell>
  );
}
