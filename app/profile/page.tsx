import Link from 'next/link';
import { Suspense } from 'react';
import { PageShell } from '@/components/page-shell';
import { PageSkeleton } from '@/components/page-skeleton';
import { buttonClass } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { formatScore } from '@/lib/format';
import { getI18n } from '@/lib/i18n/server';
import { requireParticipant } from '@/lib/participant.server';
import { createClient } from '@/lib/supabase/server';

const LANG_NAME: Record<string, string> = { uz: "O'zbekcha", ru: 'Русский', kaa: 'Qaraqalpaqsha', en: 'English' };

const initials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : '')).toUpperCase();
};

async function ProfileContent() {
  const [{ t, lang }, participant] = await Promise.all([getI18n(), requireParticipant('/profile')]);
  const supabase = await createClient();
  const [profile, results, user] = await Promise.all([
    supabase.from('profiles').select('lang, created_at').eq('id', participant.id).maybeSingle(),
    supabase.from('attempts').select('scaled_score, submitted_at').eq('status', 'submitted').not('scaled_score', 'is', null).order('submitted_at', { ascending: false }),
    supabase.auth.getUser(),
  ]);

  const scores = (results.data ?? []).map((r) => r.scaled_score as number);
  const best = scores.length ? Math.max(...scores) : null;
  const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
  const hasPassword = user.data.user?.app_metadata?.participant_password === true;
  const since = profile.data?.created_at ? new Date(profile.data.created_at).toLocaleDateString('ru-RU', { timeZone: 'Asia/Tashkent' }) : '—';
  const score = (n: number | null) => (n === null ? '—' : `≈ ${formatScore(n, lang)}`);

  const rows: [string, string][] = [
    [t('profile.phone'), participant.phone ?? '—'],
    [t('profile.grade'), participant.grade ? t(`grades.${participant.grade as '9' | '10' | '11' | 'bitirgan'}`) : '—'],
    [t('profile.language'), LANG_NAME[profile.data?.lang ?? lang] ?? lang],
    [t('profile.since'), since],
  ];
  const stats: [string, string][] = [
    [t('profile.exams'), String(scores.length)],
    [t('profile.best'), score(best)],
    [t('profile.avg'), score(avg)],
    [t('profile.last'), score(scores[0] ?? null)],
  ];

  return (
    <PageShell>
      <main className="mx-auto flex w-full max-w-[1000px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6">
        <Chip>{t('profile.title')}</Chip>

        <section className="flex flex-col gap-5 rounded-3xl border-2 border-b-[6px] border-line-strong bg-white p-5 shadow-card sm:p-6">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex size-16 shrink-0 items-center justify-center rounded-full border-2 border-brand-soft bg-brand-tint font-heading text-[24px] font-semibold text-brand-ink" aria-hidden>
              {initials(participant.fullName)}
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="font-heading text-[28px] leading-9 font-semibold break-words text-ink">{participant.fullName}</h1>
              <p className="text-[16px] font-bold text-muted">{t('profile.details')}</p>
            </div>
            <Link href="/start?edit=1" className={buttonClass('primary')}>
              {t('profile.edit')}
            </Link>
          </div>

          <dl className="grid gap-3 sm:grid-cols-2">
            {rows.map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-surface px-4 py-3">
                <dt className="text-[14px] font-bold text-muted">{k}</dt>
                <dd className="text-[18px] font-extrabold text-ink">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-line px-4 py-3">
            <div className="min-w-0">
              <p className="text-[14px] font-bold text-muted">{t('profile.password')}</p>
              <p className={`text-[18px] font-extrabold ${hasPassword ? 'text-success-ink' : 'text-ink'}`}>{hasPassword ? t('profile.passwordSet') : t('profile.passwordNone')}</p>
              {!hasPassword && <p className="mt-1 max-w-[520px] text-[14px] leading-5 font-semibold text-muted">{t('profile.passwordNoneHint')}</p>}
            </div>
            <Link href="/start?edit=1" className={buttonClass('secondary', '', 'sm')}>
              {hasPassword ? t('profile.changePassword') : t('profile.setPassword')}
            </Link>
          </div>
        </section>

        <section className="flex flex-col gap-3 rounded-3xl border-2 border-b-[6px] border-line-strong bg-white p-5 shadow-card sm:p-6" aria-label={t('profile.statsTitle')}>
          <h2 className="font-heading text-[22px] font-semibold text-ink">{t('profile.statsTitle')}</h2>
          {scores.length === 0 ? (
            <p className="text-[17px] font-semibold text-muted">{t('profile.none')}</p>
          ) : (
            <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {stats.map(([k, v]) => (
                <div key={k} className="rounded-2xl bg-surface px-4 py-3">
                  <dt className="text-[14px] font-bold text-muted">{k}</dt>
                  <dd className="text-[22px] font-black text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="flex flex-wrap gap-3">
            <Link href="/history" className={buttonClass('secondary', '', 'sm')}>
              {t('profile.toHistory')}
            </Link>
            <Link href="/exams" className={buttonClass('secondary', '', 'sm')}>
              {t('profile.toExams')}
            </Link>
          </div>
        </section>
      </main>
    </PageShell>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProfileContent />
    </Suspense>
  );
}
