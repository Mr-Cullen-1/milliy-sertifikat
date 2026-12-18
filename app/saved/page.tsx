import Link from 'next/link';
import { z } from 'zod';
import { MistakesList, type MistakeRow } from '@/components/mistakes/mistakes-list';
import { MistakesTabs } from '@/components/mistakes/mistakes-tabs';
import { PageShell } from '@/components/page-shell';
import { ArrowRightIcon } from '@/components/panel/icons';
import { ButtonLink, EmptyCard, PageHead, PageMain, btnPrimary } from '@/components/panel/ui';
import { describeAnswer, describeKey } from '@/lib/exam/answer-state';
import { parsePayload } from '@/lib/exam/payload';
import { parseAnswer } from '@/lib/exam/schemas';
import { savedSchema } from '@/lib/exam/stats';
import { shortDate } from '@/lib/home/dates';
import { blockCodeOf } from '@/lib/i18n/blocks';
import { getI18n } from '@/lib/i18n/server';
import { topicName } from '@/lib/i18n/topics';
import { requireParticipant } from '@/lib/participant.server';
import { createClient } from '@/lib/supabase/server';

/** Saqlangan savollar: ishtirokchi yer belgisi bilan saqlaganlari (yangisidan eskisiga). Xatolar daftari bilan bir xil tuzilma. */
export default async function SavedPage() {
  const [{ t, lang }] = await Promise.all([getI18n(), requireParticipant('/saved')]);
  const supabase = await createClient();

  const [savedRes, topics, mistakesRes] = await Promise.all([
    supabase.rpc('get_my_saved', { p_lang: lang }),
    supabase.from('topics').select('id, name_uz'),
    supabase.rpc('get_my_mistakes', { p_lang: lang }),
  ]);
  if (savedRes.error) throw new Error(`get_my_saved: ${savedRes.error.message}`);
  if (topics.error) throw new Error(`topics: ${topics.error.message}`);

  const uzName = new Map((topics.data ?? []).map((x) => [x.id, x.name_uz]));
  const saved = z.array(savedSchema).parse(savedRes.data ?? []);
  const mistakeCount = mistakesRes.error || !Array.isArray(mistakesRes.data) ? null : mistakesRes.data.length;
  const blockLabel = (id: number) => {
    const code = blockCodeOf(id);
    return code ? t(`blocks.${code}`) : String(id);
  };

  // Bo'lim tartibida, ichida yangisi birinchi; buzilgan payload'li savollar o'tkazib yuboriladi.
  const rows: MistakeRow[] = [...saved]
    .sort((a, b) => a.block_id - b.block_id || b.saved_at.localeCompare(a.saved_at))
    .flatMap((s): MistakeRow[] => {
      let payload;
      try {
        payload = parsePayload(s.type, s.payload);
      } catch {
        return [];
      }
      const y2Ids = payload.type === 'y2' ? payload.data.items.map((i) => i.id) : [];
      const last = parseAnswer(s.type, s.last_value);
      return [
        {
          id: s.question_id,
          blockId: s.block_id,
          blockLabel: blockLabel(s.block_id),
          topicText: topicName(s.topic_id, lang, uzName.get(s.topic_id)),
          dateText: shortDate(s.saved_at, lang),
          locked: false,
          detail: {
            stemMd: s.stem_md,
            figure: payload.data.figure ?? null,
            lastText: describeAnswer(s.type, last, y2Ids, t('mistakes.noAnswer')),
            lastOk: !!s.last_correct,
            correct: describeKey(s.type, s.correct_answer, y2Ids) || null,
            solutionMd: s.solution_md || null,
            mistakeNoteMd: s.mistake_note_md || null,
          },
        },
      ];
    });

  return (
    <PageShell active="mistakes">
      <PageMain>
        <PageHead
          title={t('saved.heading')}
          lead={t('saved.pageLead')}
          action={
            <ButtonLink href="/practice" kind="soft" className="min-h-12 px-6">
              {t('mistakes.toPractice')}
              <ArrowRightIcon size={17} />
            </ButtonLink>
          }
        />
        <MistakesTabs current="saved" counts={{ mistakes: mistakeCount, saved: rows.length }} />
        {rows.length === 0 ? (
          <EmptyCard>
            <p>{t('saved.empty')}</p>
            <Link href="/history" className={btnPrimary('px-6')}>
              {t('nav.history')}
            </Link>
          </EmptyCard>
        ) : (
          <MistakesList rows={rows} savedIds={rows.map((r) => r.id)} variant="saved" />
        )}
      </PageMain>
    </PageShell>
  );
}
