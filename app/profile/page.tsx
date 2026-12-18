import { Suspense } from 'react';
import { PageSkeleton } from '@/components/page-skeleton';
import { ProfileView } from '@/components/panel/profile-view';
import { getI18n } from '@/lib/i18n/server';
import { requireParticipant } from '@/lib/participant.server';
import { createClient } from '@/lib/supabase/server';

async function ProfileContent() {
  const [{ t, lang }, participant] = await Promise.all([getI18n(), requireParticipant('/profile')]);
  const supabase = await createClient();
  const [profile, results, user] = await Promise.all([
    supabase.from('profiles').select('lang, created_at').eq('id', participant.id).maybeSingle(),
    supabase.from('attempts').select('scaled_score, submitted_at').eq('status', 'submitted').not('scaled_score', 'is', null).order('submitted_at', { ascending: false }),
    supabase.auth.getUser(),
  ]);
  return (
    <ProfileView
      t={t}
      lang={lang}
      fullName={participant.fullName}
      grade={participant.grade ?? null}
      phone={participant.phone ?? null}
      profileLang={profile.data?.lang ?? null}
      createdAt={profile.data?.created_at ?? null}
      scores={(results.data ?? []).map((r) => r.scaled_score as number)}
      hasPassword={user.data.user?.app_metadata?.participant_password === true}
    />
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProfileContent />
    </Suspense>
  );
}
