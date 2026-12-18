import Link from 'next/link';
import { z } from 'zod';
import { MistakesList, type MistakeRow } from '@/components/mistakes/mistakes-list';
import { MistakesTabs } from '@/components/mistakes/mistakes-tabs';
import { PageShell } from '@/components/page-shell';
import { ArrowRightIcon } from '@/components/panel/icons';
import { ButtonLink, EmptyCard, PageHead, PageMain, btnPrimary } from '@/components/panel/ui';
import { describeAnswer, describeKey, isAnswered } from '@/lib/exam/answer-state';
import { parsePayload } from '@/lib/exam/payload';
import { parseAnswer } from '@/lib/exam/schemas';
import { mistakeSchema } from '@/lib/exam/stats';
import { blockCodeOf } from '@/lib/i18n/blocks';
import { getI18n } from '@/lib/i18n/server';
import { topicName } from '@/lib/i18n/topics';
import { requireParticipant } from '@/lib/participant.server';
import { createClient } from '@/lib/supabase/server';

/** Xatolar daftari: har savol bo'yicha oxirgi javob; bo'lim filtri, tahlil oynasi va xabar berish. */
export default async function MistakesPage() {
  const [{ t, lang }] = await Promise.all([getI18n(), requireParticipant('/mistakes')]);
  const supabase = await createClient();

  const [mistakesRes, topics, savedRes] = await Promise.all([
    supabase.rpc('get_my_mistakes', { p_lang: lang }),
    supabase.from('topics').select('id, name_uz'),
    supabase.rpc('get_my_saved_ids'),
  ]);
  const savedIds = z.array(z.string()).catch([]).parse(savedRes.data ?? []);
  if (mistakesRes.error) throw new Error(`get_my_mistakes: ${mistakesRes.error.message}`);
  if (topics.error) throw new Error(`topics: ${topics.error.message}`);

  const uzName = new Map((topics.data ?? []).map((x) => [x.id, x.name_uz]));
  const mistakes = z.array(mistakeSchema).parse(mistakesRes.data ?? []);
  const blockLabel = (id: number) => {
    const code = blockCodeOf(id);
    return code ? t(`blocks.${code}`) : String(id);
  };

  // Bo'lim tartibida; buzilgan payload'li savollar o'tkazib yuboriladi.
  const rows: MistakeRow[] = [...mistakes]
    .sort((a, b) => a.block_id - b.block_id)
    .flatMap((m): MistakeRow[] => {
      let payload;
      try {
        payload = parsePayload(m.type, m.payload);
      } catch {
        return [];
      }
      const y2Ids = payload.type === 'y2' ? payload.data.items.map((i) => i.id) : [];
      const last = parseAnswer(m.type, m.last_value);
      return [
        {
          id: m.question_id,
          blockId: m.block_id,
          blockLabel: blockLabel(m.block_id),
          topicText: topicName(m.topic_id, lang, uzName.get(m.topic_id)),
          badge: isAnswered(m.type, last) ? { text: t('mistakes.times', { n: m.times_wrong }), tone: 'danger' } : { text: t('mistakes.noAnswerPill'), tone: 'neutral' },
          locked: false,
          detail: {
            stemMd: m.stem_md,
            figure: payload.data.figure ?? null,
            lastText: describeAnswer(m.type, last, y2Ids, t('mistakes.noAnswer')),
            correct: describeKey(m.type, m.correct_answer, y2Ids) || null,
            solutionMd: m.solution_md || null,
            mistakeNoteMd: m.mistake_note_md || null,
          },
        },
      ];
    });

  return (
    <PageShell active="mistakes">
      <PageMain>
        <PageHead
          title={t('mistakes.heading')}
          lead={t('mistakes.pageLead')}
          action={
            <ButtonLink href="/practice" kind="soft" className="min-h-12 px-6">
              {t('mistakes.toPractice')}
              <ArrowRightIcon size={17} />
            </ButtonLink>
          }
        />
        <MistakesTabs current="mistakes" counts={{ mistakes: rows.length, saved: savedIds.length }} />
        {rows.length === 0 ? (
          <EmptyCard>
            <p>{t('mistakes.empty')}</p>
            <Link href="/exams" className={btnPrimary('px-6')}>
              {t('mistakes.startExam')}
            </Link>
          </EmptyCard>
        ) : (
          <MistakesList rows={rows} savedIds={savedIds} variant="mistakes" />
        )}
      </PageMain>
    </PageShell>
  );
}
