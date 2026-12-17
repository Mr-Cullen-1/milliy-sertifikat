import { z } from 'zod';

// admin_* RPC javoblari (jsonb) uchun sxemalar

const num = z.coerce.number();
const str = z.string();

export const overviewSchema = z.object({
  participants: num,
  attempts_active: num,
  attempts_submitted: num,
  attempts_24h: num,
  test_attempts: num,
  avg_scaled: num.nullable(),
  levels: z.record(z.string(), num),
  /** faqat mock (pool = exam) savollari */
  questions: z.object({ total: num, published: num, draft: num }),
  practice: z.object({ total: num, published: num, sessions_7d: num }),
  open_reports: num,
  stuck_attempts: num,
  exams: z.array(
    z.object({
      id: z.string(),
      code: z.string().nullable(),
      title: z.string(),
      status: z.enum(['draft', 'published', 'archived']),
      published_at: z.string().nullable(),
      items: num,
      attempts: num,
      submitted: num,
      avg_scaled: num.nullable(),
    }),
  ),
});
export type Overview = z.infer<typeof overviewSchema>;

export const attemptRowSchema = z.object({
  id: z.string(),
  exam_id: z.string(),
  exam_title: z.string(),
  exam_code: z.string().nullable(),
  user_id: z.string(),
  name: z.string().nullable(),
  phone: z.string().nullable(),
  grade: z.string().nullable(),
  status: z.enum(['in_progress', 'submitted']),
  started_at: z.string(),
  submitted_at: z.string().nullable(),
  deadline_at: z.string(),
  submit_reason: z.enum(['user', 'timeout']).nullable(),
  raw_score: num.nullable(),
  max_raw: num.nullable(),
  scaled_score: num.nullable(),
  level: z.string().nullable(),
  tab_switches: num,
  is_tester: z.boolean(),
});
export type AttemptRow = z.infer<typeof attemptRowSchema>;
export const attemptsPageSchema = z.object({ total: num, rows: z.array(attemptRowSchema) });

export const participantRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string().nullable(),
  grade: z.string().nullable(),
  lang: z.string().nullable(),
  platform: z.string().nullable(),
  created_at: z.string(),
  consent_at: z.string().nullable(),
  is_pro: z.boolean(),
  is_tester: z.boolean(),
  attempts: num,
  practice: num,
  best_scaled: num.nullable(),
  last_attempt_at: z.string().nullable(),
});
export type ParticipantRow = z.infer<typeof participantRowSchema>;
export const participantsPageSchema = z.object({ total: num, rows: z.array(participantRowSchema) });

export const questionStatSchema = z.object({
  question_id: z.string(),
  external_id: z.string().nullable(),
  block_id: num,
  type: z.enum(['y1', 'y2', 'o']),
  difficulty: z.enum(['L1', 'L2', 'L3']),
  position: num.nullable(),
  answered: num,
  correct: num,
});
export const questionStatsSchema = z.array(questionStatSchema);

/** Variant savollari bo'yicha haqiqiy natijalar (admin_exam_item_stats) */
export const examItemStatsSchema = z.array(
  z.object({
    question_id: z.string(),
    position: num,
    submitted: num,
    answered: num,
    correct: num,
    avg_time: num.nullable(),
    choices: z.record(z.string(), num),
  }),
);

export const questionAnalysisSchema = z.object({
  mock: z.object({ answered: num, correct: num, avg_time: num.nullable(), choices: z.record(z.string(), num) }),
  practice: z.object({ answered: num, correct: num, choices: z.record(z.string(), num) }),
});

// --- Savol xabarlari ---

export const reportGroupSchema = z.object({
  question_id: z.string(),
  external_id: z.string().nullable(),
  pool: z.enum(['exam', 'practice']),
  type: z.enum(['y1', 'y2', 'o']),
  block_id: num,
  question_status: z.enum(['draft', 'review', 'published', 'archived']),
  exams: z.array(z.string()),
  reports: num,
  users: num,
  reasons: z.record(z.string(), num),
  last_at: z.string(),
  sample_note: z.string().nullable(),
});
export const reportsPageSchema = z.object({ total: num, rows: z.array(reportGroupSchema) });

export const questionReportSchema = z.object({
  id: z.string(),
  reason: z.string(),
  note: z.string().nullable(),
  source: z.string(),
  context: z.string().nullable(),
  status: z.enum(['open', 'resolved', 'rejected']),
  resolution_note: z.string().nullable(),
  resolved_at: z.string().nullable(),
  created_at: z.string(),
  user_id: z.string(),
  user_name: z.string().nullable(),
});
export type QuestionReport = z.infer<typeof questionReportSchema>;
export const questionReportsSchema = z.array(questionReportSchema);

// --- Tafsilotlar ---

export const attemptDetailSchema = z.object({
  attempt: z.object({
    id: z.string(),
    exam_id: z.string(),
    exam_title: z.string(),
    exam_code: z.string().nullable(),
    user_id: z.string(),
    name: z.string().nullable(),
    phone: z.string().nullable(),
    grade: z.string().nullable(),
    is_tester: z.boolean(),
    status: z.enum(['in_progress', 'submitted']),
    started_at: z.string(),
    submitted_at: z.string().nullable(),
    deadline_at: z.string(),
    submit_reason: z.enum(['user', 'timeout']).nullable(),
    raw_score: num.nullable(),
    max_raw: num.nullable(),
    scaled_score: num.nullable(),
    level: z.string().nullable(),
    tab_switches: num,
    server_now: z.string(),
  }),
  items: z.array(
    z.object({
      position: num,
      section: z.enum(['y1', 'y2', 'o']),
      question_id: z.string(),
      external_id: z.string().nullable(),
      type: z.enum(['y1', 'y2', 'o']),
      block_id: num,
      difficulty: z.enum(['L1', 'L2', 'L3']),
      answered: z.boolean(),
      value: z.unknown().nullable(),
      is_correct: z.boolean().nullable(),
      score: num.nullable(),
      max_score: num.nullable(),
      score_part: z.unknown().nullable(),
      time_spent_sec: num,
      flagged: z.boolean(),
      key: z.unknown().nullable(),
    }),
  ),
});
export type AttemptDetail = z.infer<typeof attemptDetailSchema>;

export const participantDetailSchema = z.object({
  profile: z.object({
    id: z.string(),
    name: z.string(),
    phone: z.string().nullable(),
    grade: z.string().nullable(),
    lang: z.string().nullable(),
    platform: z.string().nullable(),
    created_at: z.string(),
    consent_at: z.string().nullable(),
    is_pro: z.boolean(),
    is_tester: z.boolean(),
    is_guest: z.boolean(),
  }),
  attempts: z.array(
    z.object({
      id: z.string(),
      exam_title: z.string(),
      exam_code: z.string().nullable(),
      status: z.enum(['in_progress', 'submitted']),
      started_at: z.string(),
      submitted_at: z.string().nullable(),
      submit_reason: z.enum(['user', 'timeout']).nullable(),
      deadline_at: z.string(),
      raw_score: num.nullable(),
      max_raw: num.nullable(),
      scaled_score: num.nullable(),
      level: z.string().nullable(),
      tab_switches: num,
    }),
  ),
  practice: z.array(
    z.object({
      id: z.string(),
      block_id: num,
      element_code: z.string().nullable(),
      difficulty: z.string().nullable(),
      mode: z.string(),
      question_count: num,
      correct_count: num.nullable(),
      status: z.string(),
      started_at: z.string(),
    }),
  ),
  practice_total: num,
  blocks: z.array(z.object({ block_id: num, answered: num, correct: num })),
  reports: num,
});
export type ParticipantDetail = z.infer<typeof participantDetailSchema>;

// --- Statistika ---

const eligible = { size: num, d1_eligible: num, d1: num, d7_eligible: num, d7: num, d30_eligible: num, d30: num };

export const statsSchema = z.object({
  range: z.object({ from: str, to: str, today: str }),
  cards: z.object({
    total_users: num,
    new_users: num,
    active_users: num,
    attempts_started: num,
    attempts_submitted: num,
    avg_scaled: num.nullable(),
    practice_started: num,
    practice_submitted: num,
  }),
  daily: z.array(z.object({ day: str, new_web: num, new_android: num, new_unknown: num, active: num, attempts: num, practice: num })),
  cohorts: z.array(z.object({ wk: str, ...eligible })),
  funnel: z.object({ registered: num, started_mock: num, submitted_mock: num, two_mocks: num, practiced: num, returned: num }),
  exams: z.array(
    z.object({
      id: z.string(),
      code: z.string().nullable(),
      title: z.string(),
      status: z.enum(['draft', 'published', 'archived']),
      attempts: num,
      submitted: num,
      avg_scaled: num.nullable(),
      avg_minutes: num.nullable(),
    }),
  ),
  score_hist: z.array(z.object({ from: num, n: num })),
  levels: z.record(z.string(), num),
  blocks: z.array(z.object({ block_id: num, mock_answered: num, mock_correct: num, practice_answered: num, practice_correct: num })),
  elements: z.array(z.object({ code: str, name: str, answered: num, correct: num })),
});
export type Stats = z.infer<typeof statsSchema>;

export const practiceOverviewSchema = z.object({
  pool: z.object({ total: num, published: num, other: num }),
  matrix: z.array(z.object({ block_id: num, difficulty: z.enum(['L1', 'L2', 'L3']), n: num })),
  sessions: z.object({ total: num, submitted: num, last7: num, by_mode: z.record(z.string(), num) }),
  answers: z.object({ answered: num, correct: num }),
  blocks: z.array(z.object({ block_id: num, pool: num, answered: num, correct: num })),
  elements: z.array(z.object({ code: str, name: str, pool: num, answered: num, correct: num })),
  hardest: z.array(
    z.object({ question_id: str, external_id: z.string().nullable(), block_id: num, difficulty: z.enum(['L1', 'L2', 'L3']), answered: num, correct: num }),
  ),
  unseen: num,
});
export type PracticeOverview = z.infer<typeof practiceOverviewSchema>;

export const PAGE_SIZE = 50;
