import { z } from 'zod';
import { PageShell } from '@/components/page-shell';
import { PracticeAside, type PracticeRowView } from '@/components/panel/practice-aside';
import { PageHead, PageMain, Pill } from '@/components/panel/ui';
import { LayersIcon } from '@/components/panel/icons';
import { PracticeSetup, type SetupGroup } from '@/components/practice/practice-setup';
import { ELEMENTS } from '@/config/elements';
import { BLOCK_CODES } from '@/config/topics';
import { shortDate } from '@/lib/home/dates';
import { getI18n } from '@/lib/i18n/server';
import { requireParticipant } from '@/lib/participant.server';
import { elementLabelKey } from '@/lib/practice/config';
import { elementStatSchema, practiceListRowSchema } from '@/lib/practice/state';
import { createClient } from '@/lib/supabase/server';

/** Mashq: sozlash (bo'lim, mavzu, qiyinlik, rejim, savollar soni), tugallanmagan mashq va oxirgi mashqlar. Mashq savollari mock variantlardan alohida zaxirada. */
export default async function PracticePage() {
  const [{ t, lang }] = await Promise.all([getI18n(), requireParticipant('/practice')]);
  const supabase = await createClient();
  const [statsRes, listRes] = await Promise.all([supabase.rpc('get_practice_element_stats'), supabase.rpc('list_my_practice', { p_limit: 8 })]);
  // Migratsiya qo'llanmagan yoki zaxira bo'sh bo'lsa sahifa xatosiz, bo'sh holatda ochiladi
  const stats = z.array(elementStatSchema).catch([]).parse(statsRes.data ?? []);
  const recent = z.array(practiceListRowSchema).catch([]).parse(listRes.data ?? []);

  // Rasmiy 21 mazmun elementi, 7 bo'lim bo'yicha guruhlangan
  const groups: SetupGroup[] = [];
  for (const e of ELEMENTS) {
    const rows = stats.filter((s) => s.element_code === e.code);
    const n = (d: string) => rows.find((r) => r.difficulty === d)?.n ?? 0;
    const element = { code: e.code, label: t(elementLabelKey(e.code)), counts: { L1: n('L1'), L2: n('L2'), L3: n('L3'), all: rows.reduce((a, r) => a + r.n, 0) } };
    const last = groups[groups.length - 1];
    if (last && last.block === e.block) last.elements.push(element);
    else groups.push({ block: e.block, label: t(`blocks.${e.block}`), elements: [element] });
  }
  const empty = groups.every((g) => g.elements.every((e) => e.counts.all === 0));
  const modeName = { practice: t('practice.modePractice'), timed: t('practice.modeTimed'), exam: t('practice.modeExam') };

  const views: PracticeRowView[] = recent.map((r) => ({
    id: r.id,
    title: r.element_code ? t(elementLabelKey(r.element_code)) : t(`blocks.${BLOCK_CODES[r.block_id - 1] ?? 'sonlar'}`),
    code: r.element_code ?? null,
    modeName: modeName[r.mode],
    dateText: shortDate(r.started_at, lang),
    questionCount: r.question_count,
    done: r.status === 'submitted',
    correct: r.correct_count,
  }));
  const active = views.find((v) => !v.done) ?? null;

  return (
    <PageShell active="practice" fit>
      <PageMain className="xl:min-h-0">
        <PageHead
          title={t('practice.heading')}
          lead={t('practice.pageLead')}
          action={
            <Pill tone="brand" className="px-3.5 py-1.5 text-[14.5px]">
              <LayersIcon size={16} />
              {t('practice.stats', { b: groups.length, m: ELEMENTS.length })}
            </Pill>
          }
        />
        {empty ? (
          <p className="text-[17px] font-[560] text-[#64617c]">{t('practice.poolEmpty')}</p>
        ) : (
          <PracticeSetup groups={groups} aside={<PracticeAside active={active} recent={views} t={t} />} />
        )}
      </PageMain>
    </PageShell>
  );
}
