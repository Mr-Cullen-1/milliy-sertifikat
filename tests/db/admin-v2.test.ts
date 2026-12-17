import type { PGlite } from '@electric-sql/pglite';
import { randomUUID } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import { finalizeAttempt } from '../../lib/exam/finalize';
import { as, buildExam, CORRECT_ANSWERS, createDb, newUser, pgliteStore, type BuiltExam } from './helpers';

let db: PGlite;
let exam: BuiltExam;
let admin: string;
let editor: string;
let alice: string; // haqiqiy ishtirokchi (veb)
let bob: string; // haqiqiy ishtirokchi (android)
let tester: string; // @tester.invalid
let aliceAttempt: string;

beforeAll(async () => {
  db = await createDb();
  exam = await buildExam(db, { publish: true });
  await db.query(`update public.exams set code = 'V1', title = 'Variant 1' where id = $1`, [exam.examId]);
  admin = await newUser(db, 'admin');
  editor = await newUser(db, 'editor');
  alice = await newUser(db);
  bob = await newUser(db);
  tester = await newUser(db);
  await db.query(`update public.profiles set name = 'Ali Valiyev', grade = '10', lang = 'uz', platform = 'web' where id = $1`, [alice]);
  await db.query(`update public.profiles set name = 'Bobur Karimov', grade = '11', lang = 'ru', platform = 'android', is_pro = true where id = $1`, [bob]);
  await db.query(`update public.profiles set name = 'Test Akkaunt' where id = $1`, [tester]);
  await db.query(`update auth.users set email = $2 where id = $1`, [tester, `t-${randomUUID()}@tester.invalid`]);

  aliceAttempt = await submit(alice, (pos) => (pos <= 32 ? CORRECT_ANSWERS.y1 : null));
  await submit(bob, (pos) => (pos <= 10 ? CORRECT_ANSWERS.y1 : pos === 11 ? 'D' : null));
  await submit(tester, (pos) => (pos <= 32 ? CORRECT_ANSWERS.y1 : null));
}, 120_000);

const one = async <T extends Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T> => (await db.query<T>(sql, params)).rows[0]!;
const asAdmin = <T>(fn: () => Promise<T>) => as(db, 'authenticated', admin, fn);

async function submit(user: string, pick: (pos: number) => unknown): Promise<string> {
  const r = await as(db, 'authenticated', user, () => one<{ r: { attempt_id: string } }>('select public.start_attempt($1) as r', [exam.examId]));
  const attemptId = r.r.attempt_id;
  for (let pos = 1; pos <= 45; pos++) {
    const v = pick(pos);
    if (v === null) continue;
    await as(db, 'authenticated', user, () => db.query('select public.save_answer($1, $2, $3::jsonb)', [attemptId, exam.questionIds[pos - 1], JSON.stringify(v)]));
  }
  await finalizeAttempt(pgliteStore(db), attemptId, { onlyIfExpired: false });
  return attemptId;
}

describe('test hisoblar statistikadan chiqariladi', () => {
  it('admin_overview: faqat haqiqiy ishtirokchilar; test urinishlari alohida', async () => {
    const o = await asAdmin(() =>
      one<{ o: { participants: number; attempts_submitted: number; test_attempts: number; exams: { id: string; attempts: number; submitted: number }[]; questions: { total: number }; practice: { total: number } } }>(
        'select public.admin_overview() as o',
      ),
    ).then((x) => x.o);
    expect(o.participants).toBe(2); // alice, bob (tester va xodimlar yo'q)
    expect(o.attempts_submitted).toBe(2);
    expect(o.test_attempts).toBe(1);
    expect(o.exams.find((e) => e.id === exam.examId)).toMatchObject({ attempts: 2, submitted: 2 });
    expect(o.questions.total).toBe(45); // faqat mock savollari
    expect(o.practice.total).toBe(0);
  });

  it('admin_attempts: qidiruv, test hisoblarni yashirish, sana oralig\'i', async () => {
    const q = (args: string) => asAdmin(() => one<{ a: { total: number; rows: { name: string; is_tester: boolean }[] } }>(`select public.admin_attempts(${args}) as a`).then((x) => x.a));
    expect((await q('50, 0')).total).toBe(3);
    const hidden = await q('50, 0, null, null, null, null, null, true');
    expect(hidden.total).toBe(2);
    expect(hidden.rows.some((r) => r.is_tester)).toBe(false);
    const found = await q(`50, 0, null, null, 'valiyev'`);
    expect(found.total).toBe(1);
    expect(found.rows[0]!.name).toBe('Ali Valiyev');
    const future = await q(`50, 0, null, null, null, current_date + 5, null`);
    expect(future.total).toBe(0);
  });
});

describe('admin_participants: filtrlar va saralash', () => {
  const list = (args: string) => asAdmin(() => one<{ p: { total: number; rows: { name: string; is_tester: boolean; platform: string | null }[] } }>(`select public.admin_participants(${args}) as p`).then((x) => x.p));

  it('sinf, til, Pro, test, platforma filtrlari', async () => {
    expect((await list('50, 0')).total).toBe(3); // alice, bob, tester
    expect((await list(`50, 0, null, '10'`)).rows.map((r) => r.name)).toEqual(['Ali Valiyev']);
    expect((await list(`50, 0, null, null, 'ru'`)).total).toBe(1);
    expect((await list('50, 0, null, null, null, true')).rows.map((r) => r.name)).toEqual(['Bobur Karimov']);
    expect((await list(`50, 0, null, null, null, null, 'only'`)).rows.map((r) => r.name)).toEqual(['Test Akkaunt']);
    expect((await list(`50, 0, null, null, null, null, 'hide'`)).total).toBe(2);
    expect((await list(`50, 0, null, null, null, null, null, 'android'`)).rows.map((r) => r.name)).toEqual(['Bobur Karimov']);
    expect((await list(`50, 0, null, null, null, null, null, 'unknown'`)).rows.map((r) => r.name)).toEqual(['Test Akkaunt']);
  });

  it('saralash: ism va eng yaxshi ball bo\'yicha', async () => {
    expect((await list(`50, 0, null, null, null, null, 'hide', null, 'name'`)).rows.map((r) => r.name)).toEqual(['Ali Valiyev', 'Bobur Karimov']);
    // alice: 32 to'g'ri y1; bob: 10 to'g'ri => alice yuqori
    expect((await list(`50, 0, null, null, null, null, 'hide', null, 'best'`)).rows[0]!.name).toBe('Ali Valiyev');
  });
});

describe('urinish va ishtirokchi tafsiloti', () => {
  it('admin_attempt_detail: 45 ta topshiriq, javob va kalit bilan', async () => {
    const d = await asAdmin(() =>
      one<{ d: { attempt: { name: string; status: string }; items: { position: number; answered: boolean; is_correct: boolean | null; key: unknown }[] } }>(
        'select public.admin_attempt_detail($1) as d',
        [aliceAttempt],
      ),
    ).then((x) => x.d);
    expect(d.attempt).toMatchObject({ name: 'Ali Valiyev', status: 'submitted' });
    expect(d.items).toHaveLength(45);
    expect(d.items[0]).toMatchObject({ position: 1, answered: true, is_correct: true, key: { correct: 'A' } });
    expect(d.items[44]).toMatchObject({ position: 45, answered: false });
    const missing = await asAdmin(() => one<{ d: unknown }>('select public.admin_attempt_detail($1) as d', [randomUUID()]));
    expect(missing.d).toBeNull();
  });

  it('admin_participant_detail: profil, urinishlar, bo\'lim aniqligi; xodim uchun null', async () => {
    const d = await asAdmin(() =>
      one<{ d: { profile: { name: string; platform: string }; attempts: unknown[]; blocks: { block_id: number; answered: number; correct: number }[] } }>('select public.admin_participant_detail($1) as d', [alice]),
    ).then((x) => x.d);
    expect(d.profile).toMatchObject({ name: 'Ali Valiyev', platform: 'web' });
    expect(d.attempts).toHaveLength(1);
    expect(d.blocks).toHaveLength(7);
    expect(d.blocks.reduce((s, b) => s + b.correct, 0)).toBe(32);
    const staff = await asAdmin(() => one<{ d: unknown }>('select public.admin_participant_detail($1) as d', [editor]));
    expect(staff.d).toBeNull();
  });
});

describe('admin_exam_item_stats va admin_question_analysis', () => {
  it('to\'g\'ri %, variantlar taqsimoti (test hisob kirmaydi)', async () => {
    const s = await asAdmin(() =>
      one<{ s: { position: number; submitted: number; answered: number; correct: number; choices: Record<string, number> }[] }>('select public.admin_exam_item_stats($1) as s', [exam.examId]),
    ).then((x) => x.s);
    expect(s).toHaveLength(45);
    // 1-savol: alice va bob to'g'ri (A), tester hisobga kirmaydi
    expect(s[0]).toMatchObject({ position: 1, submitted: 2, answered: 2, correct: 2, choices: { A: 2 } });
    // 11-savol: faqat bob 'D' deb javob berdi
    expect(s[10]).toMatchObject({ position: 11, answered: 2, correct: 1 });
    expect(s[10]!.choices).toEqual({ A: 1, D: 1 });

    const a = await asAdmin(() =>
      one<{ a: { mock: { answered: number; correct: number; choices: Record<string, number> }; practice: { answered: number } } }>('select public.admin_question_analysis($1) as a', [exam.questionIds[10]]),
    ).then((x) => x.a);
    expect(a.mock).toMatchObject({ answered: 2, correct: 1, choices: { A: 1, D: 1 } });
    expect(a.practice.answered).toBe(0);
  });
});

describe('admin_stats', () => {
  const stats = (platform: string | null = null, includeTest = false) =>
    asAdmin(() =>
      one<{ s: Record<string, any> }>(`select public.admin_stats(current_date - 30, current_date + 1, $1, $2) as s`, [platform, includeTest]), // eslint-disable-line @typescript-eslint/no-explicit-any
    ).then((x) => x.s);

  it('kartalar, voronka, kunlik qatorlar, test hisoblarsiz', async () => {
    const s = await stats();
    expect(s.cards).toMatchObject({ total_users: 2, new_users: 2, attempts_started: 2, attempts_submitted: 2 });
    expect(s.funnel).toMatchObject({ registered: 2, started_mock: 2, submitted_mock: 2, two_mocks: 0, practiced: 0 });
    expect(s.daily).toHaveLength(32);
    expect(s.exams.find((e: { id: string }) => e.id === exam.examId)).toMatchObject({ attempts: 2, submitted: 2 });
    expect(s.blocks).toHaveLength(7);
    expect(s.blocks.reduce((n: number, b: { mock_correct: number }) => n + b.mock_correct, 0)).toBe(32 + 10);
    expect(s.elements.length).toBeGreaterThan(0);
    const withTest = await stats(null, true);
    expect(withTest.cards.total_users).toBe(3);
  });

  it('platforma filtri: android va noma\'lum', async () => {
    expect((await stats('web')).cards.total_users).toBe(1);
    expect((await stats('android')).cards.total_users).toBe(1);
    expect((await stats('unknown')).cards.total_users).toBe(0);
    expect((await stats('unknown', true)).cards.total_users).toBe(1); // tester platformasiz
  });

  it('kohort: bugungi ro\'yxatdan o\'tganlar uchun D1/D7/D30 "hali erta" (eligible = 0)', async () => {
    const s = await stats();
    const c = s.cohorts[0];
    expect(c.size).toBe(2);
    expect(c).toMatchObject({ d1_eligible: 0, d7_eligible: 0, d30_eligible: 0, d1: 0 });
  });

  it('noto\'g\'ri oralik rad etiladi; talaba chaqira olmaydi', async () => {
    await asAdmin(async () => {
      await expect(db.query(`select public.admin_stats(current_date, current_date - 1)`)).rejects.toThrow(/stats_range_invalid/);
      await expect(db.query(`select public.admin_stats(current_date - 500, current_date)`)).rejects.toThrow(/stats_range_invalid/);
    });
    await as(db, 'authenticated', alice, async () => {
      await expect(db.query(`select public.admin_stats(current_date - 7, current_date)`)).rejects.toThrow(/forbidden/);
    });
  });
});

describe('admin_practice_overview', () => {
  it('bo\'sh zaxirada ham to\'liq tuzilma beradi', async () => {
    const o = await asAdmin(() => one<{ o: { pool: { total: number }; blocks: unknown[]; elements: unknown[]; hardest: unknown[]; unseen: number } }>('select public.admin_practice_overview() as o')).then((x) => x.o);
    expect(o.pool.total).toBe(0);
    expect(o.blocks).toHaveLength(7);
    expect(o.elements).toHaveLength(21);
    expect(o.hardest).toEqual([]);
    expect(o.unseen).toBe(0);
  });
});

describe('savol xabarlari', () => {
  const report = (user: string, question: string, reason = 'wrong_key', note: string | null = null) =>
    as(db, 'authenticated', user, () => one<{ r: boolean }>(`select public.report_question($1, $2, $3, 'android', 'attempt') as r`, [question, reason, note])).then((x) => x.r);

  it('faqat o\'zi ko\'rgan savolga xabar yuboradi; takror xabar qabul qilinmaydi', async () => {
    const stranger = await newUser(db);
    await expect(report(stranger, exam.questionIds[0]!)).rejects.toThrow(/question_not_available/);
    expect(await report(alice, exam.questionIds[0]!, 'wrong_key', 'Kalit B bo\'lishi kerak')).toBe(true);
    expect(await report(alice, exam.questionIds[0]!, 'wrong_key')).toBe(false);
    expect(await report(bob, exam.questionIds[0]!, 'wrong_key')).toBe(true);
    expect(await report(bob, exam.questionIds[0]!, 'figure')).toBe(true);
    await expect(report(alice, exam.questionIds[1]!, 'noma\'lum')).rejects.toThrow(/report_invalid/);
  });

  it('admin: savol bo\'yicha guruhlangan, turli foydalanuvchilar soni bilan', async () => {
    const r = await asAdmin(() =>
      one<{ r: { total: number; rows: { question_id: string; reports: number; users: number; reasons: Record<string, number>; exams: string[]; sample_note: string | null }[] } }>(
        `select public.admin_reports('open', 50, 0) as r`,
      ),
    ).then((x) => x.r);
    expect(r.total).toBe(1);
    expect(r.rows[0]).toMatchObject({ question_id: exam.questionIds[0], reports: 3, users: 2, reasons: { wrong_key: 2, figure: 1 }, exams: ['V1'] });
    expect(r.rows[0]!.sample_note).toBeTruthy();

    const list = await asAdmin(() => one<{ l: { reason: string; user_name: string }[] }>('select public.admin_question_reports($1) as l', [exam.questionIds[0]]));
    expect(list.l).toHaveLength(3);

    const ov = await asAdmin(() => one<{ o: { open_reports: number } }>('select public.admin_overview() as o'));
    expect(ov.o.open_reports).toBe(1);
  });

  it('talaba xabarlarni o\'qiy olmaydi va jadvalga to\'g\'ridan-to\'g\'ri yoza olmaydi', async () => {
    await as(db, 'authenticated', alice, async () => {
      await expect(db.query('select * from public.question_reports')).rejects.toThrow(/permission denied/);
      await expect(db.query(`select public.admin_reports('open')`)).rejects.toThrow(/forbidden/);
    });
    await as(db, 'anon', null, async () => {
      await expect(db.query(`select public.report_question($1, 'other')`, [exam.questionIds[0]])).rejects.toThrow(/permission denied/);
    });
  });

  it('kunlik limit: 30 tadan ortiq xabar rad etiladi', async () => {
    const heavy = await newUser(db);
    const e = await buildExam(db, { publish: true });
    const a = await as(db, 'authenticated', heavy, () => one<{ r: { attempt_id: string } }>('select public.start_attempt($1) as r', [e.examId]));
    expect(a.r.attempt_id).toBeTruthy();
    let sent = 0;
    for (let i = 0; i < 30; i++) {
      const ok = await as(db, 'authenticated', heavy, () => one<{ r: boolean }>(`select public.report_question($1, 'other', $2) as r`, [e.questionIds[i], `n${i}`]));
      if (ok.r) sent++;
    }
    expect(sent).toBe(30);
    await expect(as(db, 'authenticated', heavy, () => db.query(`select public.report_question($1, 'other')`, [e.questionIds[31]]))).rejects.toThrow(/report_limit/);
  });
});

describe('huquqlar va tozalash', () => {
  it('anon admin funksiyalarni chaqira olmaydi; ishtirokchi o\'z platformasini belgilaydi, rolni emas', async () => {
    await as(db, 'anon', null, async () => {
      await expect(db.query('select public.admin_stats(current_date - 1, current_date)')).rejects.toThrow(/permission denied/);
      await expect(db.query('select public.admin_practice_overview()')).rejects.toThrow(/permission denied/);
    });
    await as(db, 'authenticated', alice, async () => {
      await db.query(`update public.profiles set platform = 'android' where id = $1`, [alice]);
      await expect(db.query(`update public.profiles set platform = 'ios' where id = $1`, [alice])).rejects.toThrow(/check|violates/);
      await expect(db.query(`update public.profiles set role = 'admin' where id = $1`, [alice])).rejects.toThrow(/permission denied/);
    });
    await db.query(`update public.profiles set platform = 'web' where id = $1`, [alice]);
  });

  it('ishtirokchi o\'chirilganda urinish, javob va xabarlari ham o\'chadi', async () => {
    const victim = await newUser(db);
    await db.query(`update public.profiles set name = 'O''chiriladigan Odam' where id = $1`, [victim]);
    const att = await submit(victim, (pos) => (pos <= 3 ? CORRECT_ANSWERS.y1 : null));
    await as(db, 'authenticated', victim, () => db.query(`select public.report_question($1, 'other', 'x')`, [exam.questionIds[2]]));
    await db.query('delete from auth.users where id = $1', [victim]);
    expect((await one<{ n: number }>('select count(*)::int as n from public.attempts where id = $1', [att])).n).toBe(0);
    expect((await one<{ n: number }>('select count(*)::int as n from public.answers where attempt_id = $1', [att])).n).toBe(0);
    expect((await one<{ n: number }>('select count(*)::int as n from public.question_reports where user_id = $1', [victim])).n).toBe(0);
    expect((await one<{ n: number }>('select count(*)::int as n from public.profiles where id = $1', [victim])).n).toBe(0);
  });
});
