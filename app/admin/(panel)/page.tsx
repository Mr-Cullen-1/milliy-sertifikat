import Link from 'next/link';
import { Suspense } from 'react';
import { AttemptsTable } from '@/components/admin/attempts-table';
import { HBars } from '@/components/admin/charts';
import { Badge, Card, EXAM_STATUS, linkClass, Notice, PageHeader, Stat } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { LEVEL_ORDER, levelLabel } from '@/lib/admin/labels';
import { attemptsPageSchema, overviewSchema } from '@/lib/admin/schemas';
import { createClient } from '@/lib/supabase/server';

async function AdminDashboardContent({ searchParams }: PageProps<'/admin'>) {
  const supabase = await createClient();
  const [params, overviewRes, recentRes] = await Promise.all([
    searchParams,
    supabase.rpc('admin_overview'),
    supabase.rpc('admin_attempts', { p_limit: 8, p_offset: 0, p_hide_test: true }),
  ]);
  if (overviewRes.error) throw new Error(`admin_overview: ${overviewRes.error.message}`);
  if (recentRes.error) throw new Error(`admin_attempts: ${recentRes.error.message}`);

  const o = overviewSchema.parse(overviewRes.data);
  const recent = attemptsPageSchema.parse(recentRes.data);
  const maxLevel = Math.max(1, ...Object.values(o.levels));
  const byStatus = (s: 'draft' | 'published' | 'archived') => o.exams.filter((e) => e.status === s);
  const scored = o.exams.filter((e) => e.avg_scaled !== null && e.submitted > 0);

  const attention: { key: string; tone: 'warn' | 'danger'; text: string; href: string }[] = [];
  if (o.open_reports > 0) attention.push({ key: 'reports', tone: 'warn', text: `${o.open_reports} ta savol bo'yicha ochiq xabar bor`, href: '/admin/reports' });
  if (o.stuck_attempts > 0) attention.push({ key: 'stuck', tone: 'danger', text: `${o.stuck_attempts} ta urinish muddati o'tgan, lekin yopilmagan`, href: '/admin/attempts?status=in_progress' });
  if (byStatus('published').length === 0) attention.push({ key: 'nopub', tone: 'danger', text: "Ochiq variant yo'q: talabalar imtihon boshlay olmaydi", href: '/admin/exams' });

  return (
    <>
      {params.denied && <Notice tone="danger">Bu amal faqat admin roli uchun.</Notice>}
      <PageHeader
        title="Boshqaruv paneli"
        description={
          <>
            Faqat haqiqiy ishtirokchilar hisobga olinadi: test akkauntlar va xodimlarning {o.test_attempts} ta urinishi chiqarib tashlangan.
          </>
        }
      />

      {attention.length > 0 && (
        <section aria-label="Diqqat talab qiladi" className="flex flex-col gap-2">
          {attention.map((a) => (
            <Notice key={a.key} tone={a.tone}>
              <Link href={a.href} className={linkClass}>
                {a.text} →
              </Link>
            </Notice>
          ))}
        </section>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Ishtirokchilar" value={o.participants} href="/admin/participants?tester=hide" />
        <Stat label="Hozir imtihonda" value={o.attempts_active} href="/admin/attempts?status=in_progress" hint={o.stuck_attempts ? `${o.stuck_attempts} tasi qotib qolgan` : undefined} tone={o.stuck_attempts ? 'warn' : 'default'} />
        <Stat label="Topshirilgan" value={o.attempts_submitted} href="/admin/attempts?status=submitted&hide_test=1" hint={`oxirgi 24 soatda boshlangan: ${o.attempts_24h}`} />
        <Stat label="O'rtacha ball (taxminiy)" value={o.avg_scaled ?? '—'} hint="75 ballik shkala" />
        <Stat label="Mock savollari" value={o.questions.total} href="/admin/questions?pool=exam" hint={`nashr etilgan ${o.questions.published} · qoralama ${o.questions.draft}`} />
        <Stat label="Mashq savollari" value={o.practice.total} href="/admin/practice" hint={`nashr etilgan ${o.practice.published}`} />
        <Stat label="Mashq (7 kun)" value={o.practice.sessions_7d} href="/admin/practice" hint="boshlangan sessiyalar" />
        <Stat label="Ochiq xabarlar" value={o.open_reports} href="/admin/reports" tone={o.open_reports ? 'warn' : 'default'} hint="savollar bo'yicha" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Card
          title="Variantlar"
          description="Holat bo'yicha; batafsil jadval va amallar «Imtihonlar» bo'limida."
          actions={
            <Link href="/admin/exams" className={`${linkClass} text-[13px]`}>
              Hammasi →
            </Link>
          }
        >
          <div className="flex flex-wrap gap-2">
            {(['published', 'draft', 'archived'] as const).map((s) => (
              <Link key={s} href={`/admin/exams?status=${s}`}>
                <Badge tone={EXAM_STATUS[s]!.tone}>
                  {EXAM_STATUS[s]!.label}: {byStatus(s).length}
                </Badge>
              </Link>
            ))}
          </div>
          <HBars
            empty="Hali topshirilgan natija yo'q"
            rows={scored.map((e) => ({
              label: e.code ? `${e.code} · ${e.title}` : e.title,
              value: e.avg_scaled ?? 0,
              max: 75,
              text: `${e.avg_scaled} · ${e.submitted} ta`,
            }))}
          />
          <p className="text-[12px] font-medium text-muted">Chiziq: variant bo&apos;yicha o&apos;rtacha taxminiy ball (75 dan) va topshirilgan urinishlar soni.</p>
        </Card>

        <Card title="Darajalar taqsimoti" description="Topshirilgan urinishlar, taxminiy daraja bo'yicha.">
          <HBars
            empty="Hali natija yo'q"
            rows={LEVEL_ORDER.filter((l) => l in o.levels).map((l) => ({ label: levelLabel(l), value: o.levels[l] ?? 0, max: maxLevel, bg: 'bg-brand' }))}
          />
        </Card>
      </div>

      <Card
        title="Oxirgi urinishlar"
        actions={
          <Link href="/admin/attempts?hide_test=1" className={`${linkClass} text-[13px]`}>
            Hammasi →
          </Link>
        }
      >
        <AttemptsTable rows={recent.rows} compact empty="Hali urinish yo'q" />
      </Card>
    </>
  );
}

// Kontent URL ma'lumotiga (params/searchParams) bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function AdminDashboard(props: Parameters<typeof AdminDashboardContent>[0]) {
  return (
    <Suspense fallback={<BlockSkeleton />}>
      <AdminDashboardContent {...props} />
    </Suspense>
  );
}
