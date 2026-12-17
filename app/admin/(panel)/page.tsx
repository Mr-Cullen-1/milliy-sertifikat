import Link from 'next/link';
import { Suspense } from 'react';
import { AttemptsTable } from '@/components/admin/attempts-table';
import { AreaChart, Donut, HBars, Sparkline } from '@/components/admin/charts';
import { ICONS } from '@/components/admin/icons';
import { Badge, btn, Card, EXAM_STATUS, linkClass, Notice, PageHeader, Stat } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { addDays, fmtInt, todayTashkent } from '@/lib/admin/format';
import { LEVEL_ORDER, levelLabel } from '@/lib/admin/labels';
import { attemptsPageSchema, overviewSchema, statsSchema } from '@/lib/admin/schemas';
import { createClient } from '@/lib/supabase/server';

const LEVEL_COLOR: Record<string, string> = { 'A+': '#4b2fd0', A: '#6c47ff', 'B+': '#a78bfa', B: '#f57c2b', 'C+': '#fdba74', C: '#34b393', none: '#b8b6c9' };
const DAYS = 7;

async function AdminDashboardContent({ searchParams }: PageProps<'/admin'>) {
  const supabase = await createClient();
  const today = todayTashkent();
  const [params, overviewRes, statsRes, recentRes] = await Promise.all([
    searchParams,
    supabase.rpc('admin_overview'),
    supabase.rpc('admin_stats', { p_from: addDays(today, -(DAYS - 1)), p_to: today, p_include_test: false }),
    supabase.rpc('admin_attempts', { p_limit: 8, p_offset: 0, p_hide_test: true }),
  ]);
  if (overviewRes.error) throw new Error(`admin_overview: ${overviewRes.error.message}`);
  if (statsRes.error) throw new Error(`admin_stats: ${statsRes.error.message}`);
  if (recentRes.error) throw new Error(`admin_attempts: ${recentRes.error.message}`);

  const o = overviewSchema.parse(overviewRes.data);
  const recent = attemptsPageSchema.parse(recentRes.data);
  const st = statsSchema.parse(statsRes.data);
  const daily = st.daily.map((d) => ({ ...d, new_users: d.new_web + d.new_android + d.new_unknown }));
  const sum = (k: 'new_users' | 'attempts') => daily.reduce((t, d) => t + d[k], 0);
  const byStatus = (s: 'draft' | 'published' | 'archived') => o.exams.filter((e) => e.status === s);
  const levelSlices = LEVEL_ORDER.map((l) => ({ label: levelLabel(l), value: o.levels[l] ?? 0, color: LEVEL_COLOR[l]! }));
  const scored = o.exams.filter((e) => e.avg_scaled !== null && e.submitted > 0);

  const attention: { key: string; tone: 'warn' | 'danger'; text: string; href: string }[] = [];
  if (o.open_reports > 0) attention.push({ key: 'reports', tone: 'warn', text: `${o.open_reports} ta savol bo'yicha ochiq xabar bor`, href: '/admin/reports' });
  if (o.stuck_attempts > 0) attention.push({ key: 'stuck', tone: 'danger', text: `${o.stuck_attempts} ta urinish muddati o'tgan, lekin yopilmagan`, href: '/admin/attempts?status=in_progress' });
  if (byStatus('published').length === 0) attention.push({ key: 'nopub', tone: 'danger', text: "Ochiq variant yo'q: talabalar imtihon boshlay olmaydi", href: '/admin/exams' });

  return (
    <>
      {params.denied && <Notice tone="danger">Bu amal sizning rolingiz uchun yopiq.</Notice>}
      <PageHeader
        title="Boshqaruv"
        description={`Milliy sertifikat imtihonlari bo'yicha umumiy ko'rsatkichlar. Faqat haqiqiy ishtirokchilar: test akkauntlar va xodimlarning ${o.test_attempts} ta urinishi chiqarib tashlangan.`}
      >
        <Link href="/admin/import" className={btn('primary')}>
          <ICONS.upload width={16} height={16} /> Variant yuklash
        </Link>
      </PageHeader>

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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Ishtirokchilar"
          value={fmtInt(o.participants)}
          href="/admin/participants?tester=hide"
          icon={<ICONS.users />}
          hint={<span className="text-success-ink">+{sum('new_users')} oxirgi {DAYS} kunda</span>}
          chart={<Sparkline values={daily.map((d) => d.new_users)} label="Kunlik yangi ishtirokchilar" />}
        />
        <Stat
          label="Hozir imtihonda"
          value={o.attempts_active}
          href="/admin/attempts?status=in_progress"
          icon={<ICONS.signal />}
          iconTone="orange"
          tone={o.stuck_attempts ? 'warn' : 'default'}
          hint={o.stuck_attempts ? `${o.stuck_attempts} tasi qotib qolgan` : `${byStatus('published').length} ta ochiq variant`}
        />
        <Stat
          label="Topshirilgan ishlar"
          value={fmtInt(o.attempts_submitted)}
          href="/admin/attempts?status=submitted&hide_test=1"
          icon={<ICONS.check />}
          iconTone="green"
          hint={`oxirgi 24 soatda boshlangan: ${o.attempts_24h}`}
          chart={<Sparkline values={daily.map((d) => d.attempts)} color="#2fa84f" label="Kunlik boshlangan urinishlar" />}
        />
        <Stat label="O'rtacha ball" value={o.avg_scaled ?? '—'} unit="/ 75" icon={<ICONS.award />} iconTone="blue" hint="taxminiy natija" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Card title="Imtihonlar faolligi" description={`Oxirgi ${DAYS} kun, Toshkent vaqti bilan. Test akkauntlar kirmaydi.`}>
          <AreaChart
            title="Kunlik faollik"
            rows={daily}
            series={[
              { key: 'attempts', label: 'Mock urinishlari', color: '#6c47ff' },
              { key: 'practice', label: 'Mashq sessiyalari', color: '#f57c2b' },
            ]}
          />
        </Card>
        <Card title="Darajalar taqsimoti" description="Barcha topshirilgan ishlar, taxminiy daraja bo'yicha.">
          <Donut slices={levelSlices} centerLabel="natija" />
        </Card>
      </div>

      <div className="grid gap-4">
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
