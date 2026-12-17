import { Suspense } from 'react';
import { DailyChart, Funnel, HBars, ScoreHistogram } from '@/components/admin/charts';
import { ICONS } from '@/components/admin/icons';
import { Badge, btn, Card, EXAM_STATUS, Field, fieldClass, Num, Notice, PageHeader, Row, SegTabs, Stat, Table } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { addDays, fmtDayShort, fmtMinutes, fmtPct, isDay, pct, strParam, todayTashkent } from '@/lib/admin/format';
import { blockLabel, LEVEL_ORDER, levelLabel, PLATFORM_LABEL } from '@/lib/admin/labels';
import { statsSchema } from '@/lib/admin/schemas';
import { createClient } from '@/lib/supabase/server';

const PRESETS = [
  { days: 7, label: '7 kun' },
  { days: 30, label: '30 kun' },
  { days: 90, label: '90 kun' },
  { days: 180, label: '180 kun' },
] as const;

async function AdminStatsContent({ searchParams }: PageProps<'/admin/stats'>) {
  const sp = await searchParams;
  const today = todayTashkent();
  const rawTo = strParam(sp.to);
  const rawFrom = strParam(sp.from);
  let to = isDay(rawTo) ? rawTo : today;
  let from = isDay(rawFrom) ? rawFrom : addDays(to, -29);
  if (from > to) [from, to] = [to, from];
  if (Date.parse(to) - Date.parse(from) > 400 * 86400000) from = addDays(to, -400);
  const platform = ['web', 'android', 'unknown'].includes(strParam(sp.platform) ?? '') ? strParam(sp.platform) : undefined;
  const includeTest = strParam(sp.test) === '1';

  const supabase = await createClient();
  const res = await supabase.rpc('admin_stats', { p_from: from, p_to: to, p_platform: platform, p_include_test: includeTest });
  if (res.error) throw new Error(`admin_stats: ${res.error.message}`);
  const s = statsSchema.parse(res.data);

  const days = Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1;
  const presetHref = (d: number) => {
    const qs = new URLSearchParams({ from: addDays(today, -(d - 1)), to: today });
    if (platform) qs.set('platform', platform);
    if (includeTest) qs.set('test', '1');
    return `/admin/stats?${qs.toString()}`;
  };
  const activePreset = to === today ? PRESETS.find((p) => p.days === days)?.days : undefined;
  const c = s.cards;

  const f = s.funnel;
  const blocks = s.blocks;
  const elements = s.elements.filter((e) => e.answered >= 10).sort((a, b) => a.correct / a.answered - b.correct / b.answered);

  return (
    <>
      <PageHeader
        title="Statistika"
        description={
          <>
            Sana oralig&apos;i Toshkent kunlari bo&apos;yicha. <b>Faol</b> = shu kuni mock yoki mashq boshlagan ishtirokchi. Test akkauntlar va xodimlar{includeTest ? ' (hozir qo‘shilgan)' : ' chiqarib tashlangan'}.
          </>
        }
      />

      <section aria-label="Filtrlar" className="flex flex-col gap-3 rounded-xl border border-line bg-white p-3 shadow-[0_1px_2px_rgba(30,27,57,0.05)]">
        <div className="flex flex-wrap items-center gap-3">
          <SegTabs label="Davr" items={PRESETS.map((p) => ({ label: p.label, href: presetHref(p.days), active: activePreset === p.days }))} />
          <span className="text-[13px] font-semibold text-muted">
            {from} – {to} · {days} kun, Toshkent vaqti
          </span>
        </div>
        <form method="get" action="/admin/stats" className="flex flex-wrap items-end gap-3">
          <Field label="Boshlanishi">
            <input type="date" name="from" defaultValue={from} max={today} className={`${fieldClass} normal-case`} />
          </Field>
          <Field label="Tugashi">
            <input type="date" name="to" defaultValue={to} max={today} className={`${fieldClass} normal-case`} />
          </Field>
          <Field label="Platforma">
            <select name="platform" defaultValue={platform ?? ''} className={`${fieldClass} normal-case`}>
              <option value="">Hammasi</option>
              {Object.entries(PLATFORM_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <label className="flex h-9 items-center gap-2 text-[14px] font-semibold text-ink">
            <input type="checkbox" name="test" value="1" defaultChecked={includeTest} className="size-4 accent-accent" />
            Test hisoblar bilan
          </label>
          <button type="submit" className={btn('primary')}>
            Qo‘llash
          </button>
        </form>
      </section>

      {platform === 'android' && c.total_users === 0 && (
        <Notice tone="info" title="Android bo'yicha ma'lumot hali yo'q">
          Platforma <code>profiles.platform</code> ustunida saqlanadi: Android ilova ro&apos;yxatdan o&apos;tgach shu ustunga <code>&apos;android&apos;</code> yozishi kerak (docs/admin.md).
        </Notice>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={<ICONS.users />} label="Yangi ishtirokchilar" value={c.new_users} hint={`davrda ro'yxatdan o'tgan; jami ${c.total_users}`} />
        <Stat icon={<ICONS.signal />} iconTone="orange" label="Faol ishtirokchilar" value={c.active_users} hint={`davrda kamida bir marta mock/mashq boshlagan`} />
        <Stat icon={<ICONS.exam />} iconTone="blue" label="Boshlangan mocklar" value={c.attempts_started} hint={`topshirilgan: ${c.attempts_submitted} (${fmtPct(c.attempts_submitted, c.attempts_started)})`} />
        <Stat icon={<ICONS.award />} iconTone="green" label="O'rtacha ball" value={c.avg_scaled ?? '—'} unit="/ 75" hint="taxminiy natija" />
        <Stat icon={<ICONS.practice />} iconTone="orange" label="Mashq sessiyalari" value={c.practice_started} hint={`yakunlangan: ${c.practice_submitted} (${fmtPct(c.practice_submitted, c.practice_started)})`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Yangi ishtirokchilar" description="Kunlik, platforma bo'yicha.">
          <DailyChart
            title="Yangi ishtirokchilar"
            rows={s.daily}
            series={[
              { key: 'new_web', label: 'Veb', bg: 'bg-accent' },
              { key: 'new_android', label: 'Android', bg: 'bg-success' },
              { key: 'new_unknown', label: "Noma'lum", bg: 'bg-faint' },
            ]}
          />
        </Card>
        <Card title="Faollik" description="Kunlik boshlangan mock va mashq sessiyalari.">
          <DailyChart
            title="Faollik"
            rows={s.daily}
            series={[
              { key: 'attempts', label: 'Mock', bg: 'bg-brand' },
              { key: 'practice', label: 'Mashq', bg: 'bg-gold' },
            ]}
          />
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
        <Card title="Voronka" description="Davrda ro'yxatdan o'tganlar nechtasi qaysi bosqichga yetdi.">
          <Funnel
            steps={[
              { label: "Ro'yxatdan o'tdi", value: f.registered },
              { label: 'Birinchi mockni boshladi', value: f.started_mock },
              { label: 'Mockni topshirdi', value: f.submitted_mock },
              { label: '2 va undan ko‘p mock topshirdi', value: f.two_mocks },
              { label: 'Mashq qildi', value: f.practiced },
              { label: 'Keyingi kunlarda qaytdi', value: f.returned, hint: "Ro'yxatdan o'tgan kunidan keyin kamida bir kun faol bo'lgan." },
            ]}
          />
        </Card>
        <Card title="Kohortlar (haftalik)" description="D1/D7/D30: ro'yxatdan o'tgandan keyin aynan 1/7/30-kuni faol bo'lganlar ulushi.">
          <Table
            columns={['Hafta', { label: 'Hajm', right: true }, { label: 'D1', right: true }, { label: 'D7', right: true }, { label: 'D30', right: true }]}
            empty={s.cohorts.length === 0 ? 'Bu oraliqda ro‘yxatdan o‘tganlar yo‘q' : undefined}
            caption="Kohortlar"
          >
            {s.cohorts.map((k) => (
              <Row key={k.wk}>
                <td className="whitespace-nowrap">
                  {fmtDayShort(k.wk)} – {fmtDayShort(addDays(k.wk, 6))}
                </td>
                <Num>{k.size}</Num>
                <RetentionCell n={k.d1} of={k.d1_eligible} size={k.size} day={1} />
                <RetentionCell n={k.d7} of={k.d7_eligible} size={k.size} day={7} />
                <RetentionCell n={k.d30} of={k.d30_eligible} size={k.size} day={30} />
              </Row>
            ))}
          </Table>
          <p className="text-[12px] font-medium text-muted">
            «Hali erta»: kohortda N-kun hali tugamagan, shuning uchun 0% deb ko&apos;rsatilmaydi. Faollik ma&apos;lumoti mock va mashq boshlanishidan olinadi (eski ro&apos;yxatdan o&apos;tganlar uchun ham to&apos;liq).
          </p>
        </Card>
      </div>

      <Card title="Variantlar" description="Davrda boshlangan urinishlar (haqiqiy ishtirokchilar).">
        <Table
          columns={['Variant', 'Holat', { label: 'Urinish', right: true }, { label: 'Topshirilgan', right: true }, { label: 'Tugatish', right: true }, { label: "O'rtacha ball", right: true }, { label: "O'rtacha vaqt", right: true }]}
          empty={s.exams.length === 0 ? "Hali variant yo'q" : undefined}
          caption="Variantlar statistikasi"
        >
          {s.exams.map((e) => (
            <Row key={e.id} href={`/admin/exams/${e.id}`}>
              <td className="font-bold">{e.code ? `${e.code} · ${e.title}` : e.title}</td>
              <td>
                <Badge tone={EXAM_STATUS[e.status]!.tone}>{EXAM_STATUS[e.status]!.label}</Badge>
              </td>
              <Num>{e.attempts}</Num>
              <Num>{e.submitted}</Num>
              <Num>{fmtPct(e.submitted, e.attempts)}</Num>
              <Num>{e.avg_scaled ?? '—'}</Num>
              <Num>{fmtMinutes(e.avg_minutes)}</Num>
            </Row>
          ))}
        </Table>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Card title="Ball taqsimoti" description="Topshirilgan urinishlar, taxminiy ball (5 balllik oraliqlar).">
          <ScoreHistogram buckets={s.score_hist} />
        </Card>
        <Card title="Darajalar">
          <HBars
            empty="Hali natija yo'q"
            rows={LEVEL_ORDER.filter((l) => l in s.levels).map((l) => ({ label: levelLabel(l), value: s.levels[l] ?? 0, max: Math.max(1, ...Object.values(s.levels)), bg: 'bg-brand' }))}
          />
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Bo'limlar bo'yicha to'g'ri javoblar" description="Mock va mashq javoblari birga; past foiz = zaif bo'lim.">
          <HBars
            empty="Hali javob yo'q"
            rows={blocks.map((b) => {
              const answered = b.mock_answered + b.practice_answered;
              const correct = b.mock_correct + b.practice_correct;
              return {
                label: blockLabel(b.block_id),
                value: pct(correct, answered) ?? 0,
                max: 100,
                text: answered ? `${fmtPct(correct, answered)} · ${answered}` : '—',
                bg: 'bg-success',
              };
            })}
          />
          <p className="text-[12px] font-medium text-muted">O&apos;ngda: to&apos;g&apos;ri foiz · javoblar soni.</p>
        </Card>
        <Card title="Eng zaif mazmun elementlari" description="Kamida 10 ta javob bo'lgan elementlar, to'g'ri foiz o'sish tartibida (eng zaif 8 tasi).">
          <HBars
            empty="Elementlar bo'yicha yetarli javob yo'q (kamida 10 ta kerak)"
            rows={elements.slice(0, 8).map((e) => ({ label: `${e.code} ${e.name}`, value: pct(e.correct, e.answered) ?? 0, max: 100, text: `${fmtPct(e.correct, e.answered)} · ${e.answered}`, bg: 'bg-danger' }))}
          />
        </Card>
      </div>
    </>
  );
}

function RetentionCell({ n, of, size, day }: { n: number; of: number; size: number; day: number }) {
  if (of === 0) {
    return (
      <td className="text-right text-[13px] text-muted" title={`${day}-kun hali tugamagan`}>
        Hali erta
      </td>
    );
  }
  return (
    <td className="text-right tabular-nums" title={of < size ? `${size} kishidan ${of} tasida ${day}-kun tugagan` : undefined}>
      <b>{fmtPct(n, of)}</b>
      <span className="ml-1 text-[12px] font-medium text-muted">
        {n}/{of}
      </span>
    </td>
  );
}

// Kontent URL ma'lumotiga (params/searchParams) bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function AdminStatsPage(props: Parameters<typeof AdminStatsContent>[0]) {
  return (
    <Suspense fallback={<BlockSkeleton />}>
      <AdminStatsContent {...props} />
    </Suspense>
  );
}
