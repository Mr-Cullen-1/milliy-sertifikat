-- 15: Admin v2: statistika (kohortlar, voronka, platforma), savol xabarlari, urinish/ishtirokchi tafsiloti,
-- mashq statistikasi, savol sifati tahlili. Test (@tester.invalid) va xodim hisoblari statistikadan chiqariladi.
-- Hamma admin_* funksiyalar _assert_staff() bilan himoyalangan; jadvallarga to'g'ridan-to'g'ri kirish yo'q.

-- ---------------------------------------------------------------------------
-- Platforma (veb / android): ishtirokchi o'zi belgilaydi (Android ilovasi 'android' yozadi).
-- null = noma'lum (eski hisoblar).
-- ---------------------------------------------------------------------------
alter table public.profiles add column platform text check (platform in ('web', 'android'));
grant update (platform) on public.profiles to authenticated;

-- "Haqiqiy ishtirokchi": talaba roli va test akkaunt emas. Faqat boshqa security definer funksiyalar ichida ishlatiladi.
create function public._is_real_user(p_uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p join auth.users u on u.id = p.id
     where p.id = p_uid and p.role = 'student' and coalesce(u.email, '') not like '%@tester.invalid'
  );
$$;
revoke all on function public._is_real_user(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Savol xabarlari ("savolda xato bor")
-- ---------------------------------------------------------------------------
create table public.question_reports (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  reason text not null check (reason in ('wrong_key', 'wrong_text', 'wrong_translation', 'figure', 'other')),
  note text check (note is null or char_length(note) <= 500),
  source text not null default 'web' check (source in ('web', 'android')),
  context text check (context is null or context in ('attempt', 'practice', 'mistakes')),
  status text not null default 'open' check (status in ('open', 'resolved', 'rejected')),
  resolution_note text check (resolution_note is null or char_length(resolution_note) <= 500),
  resolved_by uuid references auth.users (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
-- Bitta foydalanuvchi bitta savolga bitta sabab bo'yicha bitta ochiq xabar yuboradi
create unique index question_reports_one_open_idx on public.question_reports (question_id, user_id, reason) where status = 'open';
create index question_reports_status_idx on public.question_reports (status, created_at desc);
create index question_reports_question_idx on public.question_reports (question_id);
alter table public.question_reports enable row level security;
revoke all on public.question_reports from anon, authenticated;
grant all on public.question_reports to service_role;

-- O'quvchi: faqat o'zi ko'rgan (mock yoki mashqda) savol haqida xabar. true = yangi xabar, false = allaqachon yuborilgan.
create function public.report_question(
  p_question_id uuid,
  p_reason text,
  p_note text default null,
  p_source text default 'web',
  p_context text default null
) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_note text := left(nullif(btrim(coalesce(p_note, '')), ''), 500);
  v_rows integer;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_reason is null or p_reason not in ('wrong_key', 'wrong_text', 'wrong_translation', 'figure', 'other') then
    raise exception 'report_invalid: sabab noto''g''ri';
  end if;
  if p_source not in ('web', 'android') then
    raise exception 'report_invalid: manba noto''g''ri';
  end if;
  if p_context is not null and p_context not in ('attempt', 'practice', 'mistakes') then
    raise exception 'report_invalid: kontekst noto''g''ri';
  end if;

  if not exists (
    select 1 from public.questions q
     where q.id = p_question_id and q.status in ('published', 'archived')
       and (
         exists (select 1 from public.attempts a join public.exam_items ei on ei.exam_id = a.exam_id
                  where a.user_id = v_uid and ei.question_id = q.id)
         or exists (select 1 from public.practice_items pi join public.practice_sessions s on s.id = pi.session_id
                     where s.user_id = v_uid and pi.question_id = q.id)
       )
  ) then
    raise exception 'question_not_available';
  end if;

  if (select count(*) from public.question_reports where user_id = v_uid and created_at > now() - interval '1 day') >= 30 then
    raise exception 'report_limit';
  end if;

  insert into public.question_reports (question_id, user_id, reason, note, source, context)
  values (p_question_id, v_uid, p_reason, v_note, p_source, p_context)
  on conflict do nothing;
  get diagnostics v_rows = row_count;
  return v_rows > 0;
end $$;
revoke all on function public.report_question(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.report_question(uuid, text, text, text, text) to authenticated, service_role;

-- Admin: savol bo'yicha guruhlangan xabarlar (p_status: open | resolved | rejected)
create function public.admin_reports(p_status text default 'open', p_limit integer default 50, p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  r jsonb;
begin
  perform public._assert_staff();
  select jsonb_build_object(
    'total', (select count(distinct question_id) from public.question_reports where status = p_status),
    'rows', coalesce(jsonb_agg(row order by last_at desc), '[]'::jsonb)
  ) into r
  from (
    select max(rp.created_at) as last_at,
           jsonb_build_object(
             'question_id', q.id, 'external_id', q.external_id, 'pool', q.pool, 'type', q.type, 'block_id', q.block_id,
             'question_status', q.status,
             'exams', (select coalesce(jsonb_agg(distinct coalesce(e.code, e.title)), '[]'::jsonb)
                         from public.exam_items ei join public.exams e on e.id = ei.exam_id where ei.question_id = q.id),
             'reports', count(*), 'users', count(distinct rp.user_id),
             'reasons', (select coalesce(jsonb_object_agg(x.reason, x.c), '{}'::jsonb)
                           from (select reason, count(*) as c from public.question_reports
                                  where question_id = q.id and status = p_status group by reason) x),
             'last_at', max(rp.created_at),
             'sample_note', (select n.note from public.question_reports n
                              where n.question_id = q.id and n.status = p_status and n.note is not null
                              order by n.created_at desc limit 1)
           ) as row
      from public.question_reports rp
      join public.questions q on q.id = rp.question_id
     where rp.status = p_status
     group by q.id
     order by max(rp.created_at) desc
     limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0)
  ) t;
  return r;
end $$;

-- Admin: bitta savolning hamma xabarlari
create function public.admin_question_reports(p_question uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public._assert_staff();
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', rp.id, 'reason', rp.reason, 'note', rp.note, 'source', rp.source, 'context', rp.context,
             'status', rp.status, 'resolution_note', rp.resolution_note, 'resolved_at', rp.resolved_at,
             'created_at', rp.created_at, 'user_id', rp.user_id, 'user_name', p.name
           ) order by rp.created_at desc), '[]'::jsonb)
      from public.question_reports rp left join public.profiles p on p.id = rp.user_id
     where rp.question_id = p_question
  );
end $$;

-- ---------------------------------------------------------------------------
-- Boshqaruv paneli: test/xodim hisoblarsiz; savollar pool bo'yicha ajratilgan
-- ---------------------------------------------------------------------------
create or replace function public.admin_overview() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  r jsonb;
begin
  perform public._assert_staff();
  select jsonb_build_object(
    'participants', (select count(*) from public.profiles p where public._is_real_user(p.id) and btrim(p.name) <> ''),
    'attempts_active', (select count(*) from public.attempts a where a.status = 'in_progress' and public._is_real_user(a.user_id)),
    'attempts_submitted', (select count(*) from public.attempts a where a.status = 'submitted' and public._is_real_user(a.user_id)),
    'attempts_24h', (select count(*) from public.attempts a where a.started_at > now() - interval '24 hours' and public._is_real_user(a.user_id)),
    'test_attempts', (select count(*) from public.attempts a where not public._is_real_user(a.user_id)),
    'avg_scaled', (select round(avg(a.scaled_score)::numeric, 1) from public.attempts a
                    where a.status = 'submitted' and a.scaled_score is not null and public._is_real_user(a.user_id)),
    'levels', (
      select coalesce(jsonb_object_agg(lvl, c), '{}'::jsonb)
        from (select coalesce(a.level, 'none') as lvl, count(*) as c
                from public.attempts a
               where a.status = 'submitted' and a.scaled_score is not null and public._is_real_user(a.user_id)
               group by coalesce(a.level, 'none')) t
    ),
    'questions', (
      select jsonb_build_object(
        'total', count(*),
        'published', count(*) filter (where status = 'published'),
        'draft', count(*) filter (where status in ('draft', 'review'))
      ) from public.questions where pool = 'exam'
    ),
    'practice', (
      select jsonb_build_object(
        'total', count(*),
        'published', count(*) filter (where status = 'published'),
        'sessions_7d', (select count(*) from public.practice_sessions s
                         where s.started_at > now() - interval '7 days' and public._is_real_user(s.user_id))
      ) from public.questions where pool = 'practice'
    ),
    'open_reports', (select count(distinct question_id) from public.question_reports where status = 'open'),
    'stuck_attempts', (select count(*) from public.attempts a
                        where a.status = 'in_progress' and a.deadline_at < now() - interval '15 minutes'),
    'exams', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', e.id, 'code', e.code, 'title', e.title, 'status', e.status, 'published_at', e.published_at,
        'items', (select count(*) from public.exam_items i where i.exam_id = e.id),
        'attempts', (select count(*) from public.attempts a where a.exam_id = e.id and public._is_real_user(a.user_id)),
        'submitted', (select count(*) from public.attempts a where a.exam_id = e.id and a.status = 'submitted' and public._is_real_user(a.user_id)),
        'avg_scaled', (select round(avg(a.scaled_score)::numeric, 1) from public.attempts a
                        where a.exam_id = e.id and a.status = 'submitted' and a.scaled_score is not null and public._is_real_user(a.user_id))
      ) order by e.sort, e.created_at), '[]'::jsonb)
      from public.exams e
    )
  ) into r;
  return r;
end $$;

-- ---------------------------------------------------------------------------
-- Urinishlar ro'yxati: qidiruv, sana oralig'i, test hisoblarni yashirish
-- ---------------------------------------------------------------------------
drop function public.admin_attempts(integer, integer, uuid, text);
create function public.admin_attempts(
  p_limit integer default 50,
  p_offset integer default 0,
  p_exam uuid default null,
  p_status text default null,
  p_search text default null,
  p_from date default null,
  p_to date default null,
  p_hide_test boolean default false
) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  r jsonb;
  v_q text := nullif(btrim(coalesce(p_search, '')), '');
begin
  perform public._assert_staff();
  select jsonb_build_object(
    'total', (select count(*) from public.attempts a left join public.profiles p on p.id = a.user_id
               where (p_exam is null or a.exam_id = p_exam) and (p_status is null or a.status::text = p_status)
                 and (v_q is null or p.name ilike '%' || v_q || '%' or p.phone ilike '%' || v_q || '%')
                 and (p_from is null or (a.started_at at time zone 'Asia/Tashkent')::date >= p_from)
                 and (p_to is null or (a.started_at at time zone 'Asia/Tashkent')::date <= p_to)
                 and (not p_hide_test or public._is_real_user(a.user_id))),
    'rows', coalesce(jsonb_agg(row order by started_at desc), '[]'::jsonb)
  ) into r
  from (
    select a.started_at,
           jsonb_build_object(
             'id', a.id, 'exam_id', a.exam_id, 'exam_title', e.title, 'exam_code', e.code,
             'user_id', a.user_id, 'name', p.name, 'phone', p.phone, 'grade', p.grade,
             'status', a.status, 'started_at', a.started_at, 'submitted_at', a.submitted_at, 'deadline_at', a.deadline_at,
             'submit_reason', a.submit_reason, 'raw_score', a.raw_score, 'max_raw', a.max_raw,
             'scaled_score', a.scaled_score, 'level', a.level, 'tab_switches', a.tab_switches,
             'is_tester', not public._is_real_user(a.user_id)
           ) as row
      from public.attempts a
      join public.exams e on e.id = a.exam_id
      left join public.profiles p on p.id = a.user_id
     where (p_exam is null or a.exam_id = p_exam) and (p_status is null or a.status::text = p_status)
       and (v_q is null or p.name ilike '%' || v_q || '%' or p.phone ilike '%' || v_q || '%')
       and (p_from is null or (a.started_at at time zone 'Asia/Tashkent')::date >= p_from)
       and (p_to is null or (a.started_at at time zone 'Asia/Tashkent')::date <= p_to)
       and (not p_hide_test or public._is_real_user(a.user_id))
     order by a.started_at desc
     limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0)
  ) t;
  return r;
end $$;

-- ---------------------------------------------------------------------------
-- Ishtirokchilar ro'yxati: filtrlar va saralash
-- p_tester: 'only' | 'hide' | null; p_platform: 'web' | 'android' | 'unknown' | null;
-- p_sort: 'new' (standart) | 'attempts' | 'best' | 'last' | 'name'
-- ---------------------------------------------------------------------------
drop function public.admin_participants(integer, integer, text);
create function public.admin_participants(
  p_limit integer default 50,
  p_offset integer default 0,
  p_search text default null,
  p_grade text default null,
  p_lang text default null,
  p_pro boolean default null,
  p_tester text default null,
  p_platform text default null,
  p_sort text default 'new'
) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  r jsonb;
  v_q text := nullif(btrim(coalesce(p_search, '')), '');
begin
  perform public._assert_staff();
  with base as (
    select p.id, p.created_at, p.name, p.phone, p.grade, p.lang, p.platform, p.consent_at, p.is_pro,
           coalesce(u.email, '') like '%@tester.invalid' as is_tester,
           (select count(*) from public.attempts a where a.user_id = p.id) as attempts,
           (select count(*) from public.practice_sessions s where s.user_id = p.id) as practice,
           (select max(a.scaled_score) from public.attempts a where a.user_id = p.id and a.status = 'submitted') as best_scaled,
           (select max(a.started_at) from public.attempts a where a.user_id = p.id) as last_attempt_at
      from public.profiles p left join auth.users u on u.id = p.id
     where p.role = 'student' and btrim(p.name) <> ''
       and (v_q is null or p.name ilike '%' || v_q || '%' or p.phone ilike '%' || v_q || '%')
       and (p_grade is null or p.grade = p_grade)
       and (p_lang is null or p.lang = p_lang)
       and (p_pro is null or p.is_pro = p_pro)
       and (p_tester is null
            or (p_tester = 'only' and coalesce(u.email, '') like '%@tester.invalid')
            or (p_tester = 'hide' and coalesce(u.email, '') not like '%@tester.invalid'))
       and (p_platform is null or (p_platform = 'unknown' and p.platform is null) or p.platform = p_platform)
  )
  select jsonb_build_object(
    'total', (select count(*) from base),
    'rows', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', t.id, 'name', t.name, 'phone', t.phone, 'grade', t.grade, 'lang', t.lang, 'platform', t.platform,
               'created_at', t.created_at, 'consent_at', t.consent_at, 'is_pro', t.is_pro, 'is_tester', t.is_tester,
               'attempts', t.attempts, 'practice', t.practice, 'best_scaled', t.best_scaled, 'last_attempt_at', t.last_attempt_at
             ) order by t.rn)
        from (
          select b.*, row_number() over (
                   order by
                     case when p_sort = 'attempts' then b.attempts end desc nulls last,
                     case when p_sort = 'best' then b.best_scaled end desc nulls last,
                     case when p_sort = 'last' then b.last_attempt_at end desc nulls last,
                     case when p_sort = 'name' then b.name end asc,
                     b.created_at desc
                 ) as rn
            from base b
           order by rn
           limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0)
        ) t
    ), '[]'::jsonb)
  ) into r;
  return r;
end $$;

-- ---------------------------------------------------------------------------
-- Ishtirokchi profili: urinishlar, mashqlar, bo'lim bo'yicha aniqlik (null = topilmadi)
-- ---------------------------------------------------------------------------
create function public.admin_participant_detail(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  r jsonb;
begin
  perform public._assert_staff();
  if not exists (select 1 from public.profiles where id = p_id and role = 'student') then
    return null;
  end if;
  select jsonb_build_object(
    'profile', (select jsonb_build_object(
                  'id', p.id, 'name', p.name, 'phone', p.phone, 'grade', p.grade, 'lang', p.lang, 'platform', p.platform,
                  'created_at', p.created_at, 'consent_at', p.consent_at, 'is_pro', p.is_pro,
                  'is_tester', coalesce(u.email, '') like '%@tester.invalid',
                  'is_guest', coalesce(u.email, '') like '%@guest.invalid'
                ) from public.profiles p left join auth.users u on u.id = p.id where p.id = p_id),
    'attempts', (select coalesce(jsonb_agg(jsonb_build_object(
                   'id', a.id, 'exam_title', e.title, 'exam_code', e.code, 'status', a.status,
                   'started_at', a.started_at, 'submitted_at', a.submitted_at, 'submit_reason', a.submit_reason,
                   'deadline_at', a.deadline_at, 'raw_score', a.raw_score, 'max_raw', a.max_raw,
                   'scaled_score', a.scaled_score, 'level', a.level, 'tab_switches', a.tab_switches
                 ) order by a.started_at desc), '[]'::jsonb)
                   from public.attempts a join public.exams e on e.id = a.exam_id where a.user_id = p_id),
    'practice', (select coalesce(jsonb_agg(jsonb_build_object(
                   'id', s.id, 'block_id', s.block_id, 'element_code', s.element_code, 'difficulty', s.difficulty,
                   'mode', s.mode, 'question_count', s.question_count, 'correct_count', s.correct_count,
                   'status', s.status, 'started_at', s.started_at
                 ) order by s.started_at desc), '[]'::jsonb)
                   from (select * from public.practice_sessions where user_id = p_id order by started_at desc limit 30) s),
    'practice_total', (select count(*) from public.practice_sessions where user_id = p_id),
    'blocks', (select coalesce(jsonb_agg(jsonb_build_object('block_id', b.id, 'answered', x.answered, 'correct', x.correct) order by b.sort), '[]'::jsonb)
                 from public.blocks b
                 left join lateral (
                   select count(*) filter (where z.v is not null) as answered, count(*) filter (where z.ok) as correct
                     from (
                       select an.value_json as v, an.is_correct as ok
                         from public.answers an
                         join public.attempts a on a.id = an.attempt_id and a.status = 'submitted'
                         join public.questions q on q.id = an.question_id
                        where a.user_id = p_id and q.block_id = b.id
                       union all
                       select pa.value_json, pa.is_correct
                         from public.practice_answers pa
                         join public.practice_sessions s on s.id = pa.session_id
                         join public.questions q on q.id = pa.question_id
                        where s.user_id = p_id and q.block_id = b.id
                     ) z
                 ) x on true),
    'reports', (select count(*) from public.question_reports where user_id = p_id)
  ) into r;
  return r;
end $$;

-- ---------------------------------------------------------------------------
-- Urinish tafsiloti: savolma-savol javoblar, kalit, vaqt (null = topilmadi)
-- ---------------------------------------------------------------------------
create function public.admin_attempt_detail(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  r jsonb;
begin
  perform public._assert_staff();
  select jsonb_build_object(
    'attempt', jsonb_build_object(
      'id', a.id, 'exam_id', a.exam_id, 'exam_title', e.title, 'exam_code', e.code,
      'user_id', a.user_id, 'name', p.name, 'phone', p.phone, 'grade', p.grade,
      'is_tester', coalesce(u.email, '') like '%@tester.invalid',
      'status', a.status, 'started_at', a.started_at, 'submitted_at', a.submitted_at, 'deadline_at', a.deadline_at,
      'submit_reason', a.submit_reason, 'raw_score', a.raw_score, 'max_raw', a.max_raw, 'scaled_score', a.scaled_score,
      'level', a.level, 'tab_switches', a.tab_switches, 'server_now', now()
    ),
    'items', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'position', ei.position, 'section', ei.section, 'question_id', q.id, 'external_id', q.external_id,
               'type', q.type, 'block_id', q.block_id, 'difficulty', q.difficulty,
               'answered', an.value_json is not null, 'value', an.value_json, 'is_correct', an.is_correct,
               'score', an.score, 'max_score', an.max_score, 'score_part', an.score_part,
               'time_spent_sec', coalesce(an.time_spent_sec, 0), 'flagged', coalesce(an.flagged, false), 'key', k.key_json
             ) order by ei.position), '[]'::jsonb)
        from public.exam_items ei
        join public.questions q on q.id = ei.question_id
        left join public.answers an on an.attempt_id = a.id and an.question_id = q.id
        left join public.question_keys k on k.question_id = q.id
       where ei.exam_id = a.exam_id
    )
  ) into r
  from public.attempts a
  join public.exams e on e.id = a.exam_id
  left join public.profiles p on p.id = a.user_id
  left join auth.users u on u.id = a.user_id
  where a.id = p_id;
  return r;
end $$;

-- ---------------------------------------------------------------------------
-- Variant savollari bo'yicha haqiqiy natijalar (faqat haqiqiy ishtirokchilar): to'g'ri %, vaqt, variantlar taqsimoti
-- ---------------------------------------------------------------------------
create function public.admin_exam_item_stats(p_exam uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public._assert_staff();
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
             'question_id', ei.question_id, 'position', ei.position,
             'submitted', sub.n, 'answered', s.answered, 'correct', s.correct, 'avg_time', s.avg_time, 'choices', s.choices
           ) order by ei.position), '[]'::jsonb)
      from public.exam_items ei
      cross join lateral (
        select count(*) as n from public.attempts a
         where a.exam_id = ei.exam_id and a.status = 'submitted' and public._is_real_user(a.user_id)
      ) sub
      cross join lateral (
        select count(*) filter (where an.value_json is not null) as answered,
               count(*) filter (where an.is_correct) as correct,
               round((avg(an.time_spent_sec) filter (where an.value_json is not null))::numeric, 0) as avg_time,
               (select coalesce(jsonb_object_agg(c.v, c.n), '{}'::jsonb)
                  from (select an2.value_json #>> '{}' as v, count(*) as n
                          from public.answers an2 join public.attempts a2 on a2.id = an2.attempt_id
                         where an2.question_id = ei.question_id and a2.exam_id = ei.exam_id and a2.status = 'submitted'
                           and public._is_real_user(a2.user_id) and jsonb_typeof(an2.value_json) = 'string'
                         group by 1) c) as choices
          from public.answers an join public.attempts a on a.id = an.attempt_id
         where an.question_id = ei.question_id and a.exam_id = ei.exam_id and a.status = 'submitted'
           and public._is_real_user(a.user_id)
      ) s
     where ei.exam_id = p_exam
  );
end $$;

-- Bitta savol: mock va mashq bo'yicha umumiy tahlil
create function public.admin_question_analysis(p_question uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public._assert_staff();
  return jsonb_build_object(
    'mock', (
      select jsonb_build_object(
               'answered', count(*) filter (where an.value_json is not null),
               'correct', count(*) filter (where an.is_correct),
               'avg_time', round((avg(an.time_spent_sec) filter (where an.value_json is not null))::numeric, 0),
               'choices', (select coalesce(jsonb_object_agg(c.v, c.n), '{}'::jsonb)
                             from (select an2.value_json #>> '{}' as v, count(*) as n
                                     from public.answers an2 join public.attempts a2 on a2.id = an2.attempt_id
                                    where an2.question_id = p_question and a2.status = 'submitted'
                                      and public._is_real_user(a2.user_id) and jsonb_typeof(an2.value_json) = 'string'
                                    group by 1) c))
        from public.answers an join public.attempts a on a.id = an.attempt_id
       where an.question_id = p_question and a.status = 'submitted' and public._is_real_user(a.user_id)
    ),
    'practice', (
      select jsonb_build_object(
               'answered', count(*) filter (where pa.value_json is not null),
               'correct', count(*) filter (where pa.is_correct),
               'choices', (select coalesce(jsonb_object_agg(c.v, c.n), '{}'::jsonb)
                             from (select pa2.value_json #>> '{}' as v, count(*) as n
                                     from public.practice_answers pa2 join public.practice_sessions s2 on s2.id = pa2.session_id
                                    where pa2.question_id = p_question and public._is_real_user(s2.user_id)
                                      and jsonb_typeof(pa2.value_json) = 'string'
                                    group by 1) c))
        from public.practice_answers pa join public.practice_sessions s on s.id = pa.session_id
       where pa.question_id = p_question and public._is_real_user(s.user_id)
    )
  );
end $$;

-- ---------------------------------------------------------------------------
-- Mashq (pool) umumiy ko'rinishi
-- ---------------------------------------------------------------------------
create function public.admin_practice_overview() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  r jsonb;
begin
  perform public._assert_staff();
  with pa as (
    select pa.question_id, pa.value_json, pa.is_correct, q.block_id, q.primary_topic_id
      from public.practice_answers pa
      join public.practice_sessions s on s.id = pa.session_id and public._is_real_user(s.user_id)
      join public.questions q on q.id = pa.question_id
  )
  select jsonb_build_object(
    'pool', (select jsonb_build_object(
               'total', count(*),
               'published', count(*) filter (where status = 'published'),
               'other', count(*) filter (where status <> 'published'))
               from public.questions where pool = 'practice'),
    'matrix', (select coalesce(jsonb_agg(jsonb_build_object('block_id', block_id, 'difficulty', difficulty, 'n', n)), '[]'::jsonb)
                 from (select block_id, difficulty, count(*) as n from public.questions
                        where pool = 'practice' and status = 'published' group by 1, 2) m),
    'sessions', (select jsonb_build_object(
                   'total', count(*),
                   'submitted', count(*) filter (where status = 'submitted'),
                   'last7', count(*) filter (where started_at > now() - interval '7 days'),
                   'by_mode', (select coalesce(jsonb_object_agg(mode, c), '{}'::jsonb)
                                 from (select s2.mode, count(*) as c from public.practice_sessions s2
                                        where public._is_real_user(s2.user_id) group by 1) mm))
                   from public.practice_sessions s where public._is_real_user(s.user_id)),
    'answers', (select jsonb_build_object('answered', count(*) filter (where value_json is not null),
                                          'correct', count(*) filter (where is_correct)) from pa),
    'blocks', (select coalesce(jsonb_agg(jsonb_build_object(
                 'block_id', b.id,
                 'pool', (select count(*) from public.questions q where q.pool = 'practice' and q.status = 'published' and q.block_id = b.id),
                 'answered', (select count(*) from pa where pa.block_id = b.id and pa.value_json is not null),
                 'correct', (select count(*) from pa where pa.block_id = b.id and pa.is_correct)
               ) order by b.sort), '[]'::jsonb) from public.blocks b),
    'elements', (select coalesce(jsonb_agg(jsonb_build_object(
                   'code', ce.code, 'name', ce.name_uz,
                   'pool', (select count(*) from public.questions q join public.topic_elements te on te.topic_id = q.primary_topic_id and te.is_primary
                             where q.pool = 'practice' and q.status = 'published' and te.element_code = ce.code),
                   'answered', (select count(*) from pa join public.topic_elements te on te.topic_id = pa.primary_topic_id and te.is_primary
                                 where te.element_code = ce.code and pa.value_json is not null),
                   'correct', (select count(*) from pa join public.topic_elements te on te.topic_id = pa.primary_topic_id and te.is_primary
                                where te.element_code = ce.code and pa.is_correct)
                 ) order by ce.sort), '[]'::jsonb) from public.content_elements ce),
    'hardest', (select coalesce(jsonb_agg(jsonb_build_object(
                  'question_id', h.question_id, 'external_id', h.external_id, 'block_id', h.block_id,
                  'difficulty', h.difficulty, 'answered', h.answered, 'correct', h.correct) order by h.rate asc, h.answered desc), '[]'::jsonb)
                  from (
                    select q.id as question_id, q.external_id, q.block_id, q.difficulty,
                           count(*) filter (where pa.value_json is not null) as answered,
                           count(*) filter (where pa.is_correct) as correct,
                           (count(*) filter (where pa.is_correct))::numeric / nullif(count(*) filter (where pa.value_json is not null), 0) as rate
                      from pa join public.questions q on q.id = pa.question_id and q.pool = 'practice'
                     group by q.id
                    having count(*) filter (where pa.value_json is not null) >= 5
                     order by rate asc, count(*) desc
                     limit 15
                  ) h),
    'unseen', (select count(*) from public.questions q
                where q.pool = 'practice' and q.status = 'published'
                  and not exists (select 1 from pa where pa.question_id = q.id))
  ) into r;
  return r;
end $$;

-- ---------------------------------------------------------------------------
-- Statistika: sana oralig'i (Asia/Tashkent kunlari), platforma filtri, kunlik grafik, kohortlar, voronka.
-- Faollik = o'sha kuni mock yoki mashq boshlagan. D1/D7/D30 = ro'yxatdan o'tgandan keyin aynan N-kuni faol bo'lganlar.
-- Kohortda N-kun hali tugamagan bo'lsa (d0 + N >= bugun) u mezon bo'yicha hisobga kirmaydi (eligible).
-- p_platform: 'web' | 'android' | 'unknown' | null.
-- ---------------------------------------------------------------------------
create function public.admin_stats(
  p_from date,
  p_to date,
  p_platform text default null,
  p_include_test boolean default false
) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  r jsonb;
  v_today date := (now() at time zone 'Asia/Tashkent')::date;
begin
  perform public._assert_staff();
  if p_from is null or p_to is null or p_from > p_to or p_to - p_from > 400 then
    raise exception 'stats_range_invalid';
  end if;

  with u as (
    select p.id, (p.created_at at time zone 'Asia/Tashkent')::date as d0, p.platform
      from public.profiles p join auth.users au on au.id = p.id
     where p.role = 'student' and btrim(p.name) <> ''
       and (p_include_test or coalesce(au.email, '') not like '%@tester.invalid')
       and (p_platform is null or (p_platform = 'unknown' and p.platform is null) or p.platform = p_platform)
  ),
  att as (
    select a.id, a.user_id, a.exam_id, a.status, a.scaled_score, a.level, a.started_at, a.submitted_at,
           (a.started_at at time zone 'Asia/Tashkent')::date as d
      from public.attempts a join u on u.id = a.user_id
  ),
  prs as (
    select s.id, s.user_id, s.status, s.question_count, s.correct_count,
           (s.started_at at time zone 'Asia/Tashkent')::date as d
      from public.practice_sessions s join u on u.id = s.user_id
  ),
  act as (
    select user_id, d from att union select user_id, d from prs
  ),
  ans as (
    select 'mock'::text as src, q.block_id, q.primary_topic_id as topic_id,
           (an.value_json is not null) as answered, coalesce(an.is_correct, false) as ok
      from public.answers an
      join att on att.id = an.attempt_id and att.status = 'submitted' and att.d between p_from and p_to
      join public.questions q on q.id = an.question_id
    union all
    select 'practice', q.block_id, q.primary_topic_id,
           (pa.value_json is not null), coalesce(pa.is_correct, false)
      from public.practice_answers pa
      join prs on prs.id = pa.session_id and prs.d between p_from and p_to
      join public.questions q on q.id = pa.question_id
  ),
  coh as (
    select date_trunc('week', u.d0::timestamp)::date as wk, u.id, u.d0,
           exists (select 1 from act where act.user_id = u.id and act.d = u.d0 + 1) as r1,
           exists (select 1 from act where act.user_id = u.id and act.d = u.d0 + 7) as r7,
           exists (select 1 from act where act.user_id = u.id and act.d = u.d0 + 30) as r30
      from u where u.d0 between p_from and p_to
  ),
  fun as (
    select u.id, u.d0 from u where u.d0 between p_from and p_to
  )
  select jsonb_build_object(
    'range', jsonb_build_object('from', p_from, 'to', p_to, 'today', v_today),
    'cards', jsonb_build_object(
      'total_users', (select count(*) from u),
      'new_users', (select count(*) from u where u.d0 between p_from and p_to),
      'active_users', (select count(distinct user_id) from act where d between p_from and p_to),
      'attempts_started', (select count(*) from att where d between p_from and p_to),
      'attempts_submitted', (select count(*) from att where status = 'submitted' and d between p_from and p_to),
      'avg_scaled', (select round(avg(scaled_score)::numeric, 1) from att
                      where status = 'submitted' and scaled_score is not null and d between p_from and p_to),
      'practice_started', (select count(*) from prs where d between p_from and p_to),
      'practice_submitted', (select count(*) from prs where status = 'submitted' and d between p_from and p_to)
    ),
    'daily', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'day', g.day,
               'new_web', (select count(*) from u where u.d0 = g.day and u.platform = 'web'),
               'new_android', (select count(*) from u where u.d0 = g.day and u.platform = 'android'),
               'new_unknown', (select count(*) from u where u.d0 = g.day and u.platform is null),
               'active', (select count(distinct user_id) from act where act.d = g.day),
               'attempts', (select count(*) from att where att.d = g.day),
               'practice', (select count(*) from prs where prs.d = g.day)
             ) order by g.day), '[]'::jsonb)
        from (select generate_series(p_from::timestamp, p_to::timestamp, interval '1 day')::date as day) g
    ),
    'cohorts', (
      select coalesce(jsonb_agg(to_jsonb(x) order by x.wk), '[]'::jsonb)
        from (
          select wk, count(*) as size,
                 count(*) filter (where d0 + 1 < v_today) as d1_eligible, count(*) filter (where d0 + 1 < v_today and r1) as d1,
                 count(*) filter (where d0 + 7 < v_today) as d7_eligible, count(*) filter (where d0 + 7 < v_today and r7) as d7,
                 count(*) filter (where d0 + 30 < v_today) as d30_eligible, count(*) filter (where d0 + 30 < v_today and r30) as d30
            from coh group by wk
        ) x
    ),
    'funnel', jsonb_build_object(
      'registered', (select count(*) from fun),
      'started_mock', (select count(*) from fun where exists (select 1 from att where att.user_id = fun.id)),
      'submitted_mock', (select count(*) from fun where exists (select 1 from att where att.user_id = fun.id and att.status = 'submitted')),
      'two_mocks', (select count(*) from fun where (select count(*) from att where att.user_id = fun.id and att.status = 'submitted') >= 2),
      'practiced', (select count(*) from fun where exists (select 1 from prs where prs.user_id = fun.id)),
      'returned', (select count(*) from fun where exists (select 1 from act where act.user_id = fun.id and act.d > fun.d0))
    ),
    'exams', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'id', e.id, 'code', e.code, 'title', e.title, 'status', e.status,
               'attempts', x.n, 'submitted', x.s, 'avg_scaled', x.avg_scaled, 'avg_minutes', x.avg_minutes
             ) order by e.sort, e.created_at), '[]'::jsonb)
        from public.exams e
        cross join lateral (
          select count(*) as n,
                 count(*) filter (where att.status = 'submitted') as s,
                 round((avg(att.scaled_score) filter (where att.status = 'submitted' and att.scaled_score is not null))::numeric, 1) as avg_scaled,
                 round((avg(extract(epoch from (att.submitted_at - att.started_at)) / 60) filter (where att.status = 'submitted'))::numeric, 0) as avg_minutes
            from att where att.exam_id = e.id and att.d between p_from and p_to
        ) x
       where e.status <> 'draft' or x.n > 0
    ),
    'score_hist', (
      select coalesce(jsonb_agg(jsonb_build_object('from', h.b * 5, 'n', h.n) order by h.b), '[]'::jsonb)
        from (select least(floor(scaled_score / 5), 14)::int as b, count(*) as n
                from att where status = 'submitted' and scaled_score is not null and d between p_from and p_to
               group by 1) h
    ),
    'levels', (
      select coalesce(jsonb_object_agg(l.lvl, l.c), '{}'::jsonb)
        from (select coalesce(level, 'none') as lvl, count(*) as c
                from att where status = 'submitted' and scaled_score is not null and d between p_from and p_to
               group by 1) l
    ),
    'blocks', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'block_id', b.id,
               'mock_answered', (select count(*) from ans where ans.block_id = b.id and ans.src = 'mock' and ans.answered),
               'mock_correct', (select count(*) from ans where ans.block_id = b.id and ans.src = 'mock' and ans.ok),
               'practice_answered', (select count(*) from ans where ans.block_id = b.id and ans.src = 'practice' and ans.answered),
               'practice_correct', (select count(*) from ans where ans.block_id = b.id and ans.src = 'practice' and ans.ok)
             ) order by b.sort), '[]'::jsonb)
        from public.blocks b
    ),
    'elements', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'code', ce.code, 'name', ce.name_uz,
               'answered', (select count(*) from ans join public.topic_elements te on te.topic_id = ans.topic_id and te.is_primary
                             where te.element_code = ce.code and ans.answered),
               'correct', (select count(*) from ans join public.topic_elements te on te.topic_id = ans.topic_id and te.is_primary
                            where te.element_code = ce.code and ans.ok)
             ) order by ce.sort), '[]'::jsonb)
        from public.content_elements ce
    )
  ) into r;
  return r;
end $$;

-- ---------------------------------------------------------------------------
-- Funksiya huquqlari: faqat tizimga kirgan foydalanuvchi (ichida _assert_staff / auth.uid tekshiruvi)
-- ---------------------------------------------------------------------------
revoke all on function public.admin_reports(text, integer, integer) from public, anon, authenticated;
revoke all on function public.admin_question_reports(uuid) from public, anon, authenticated;
revoke all on function public.admin_overview() from public, anon, authenticated;
revoke all on function public.admin_attempts(integer, integer, uuid, text, text, date, date, boolean) from public, anon, authenticated;
revoke all on function public.admin_participants(integer, integer, text, text, text, boolean, text, text, text) from public, anon, authenticated;
revoke all on function public.admin_participant_detail(uuid) from public, anon, authenticated;
revoke all on function public.admin_attempt_detail(uuid) from public, anon, authenticated;
revoke all on function public.admin_exam_item_stats(uuid) from public, anon, authenticated;
revoke all on function public.admin_question_analysis(uuid) from public, anon, authenticated;
revoke all on function public.admin_practice_overview() from public, anon, authenticated;
revoke all on function public.admin_stats(date, date, text, boolean) from public, anon, authenticated;

grant execute on function public.admin_reports(text, integer, integer) to authenticated, service_role;
grant execute on function public.admin_question_reports(uuid) to authenticated, service_role;
grant execute on function public.admin_overview() to authenticated, service_role;
grant execute on function public.admin_attempts(integer, integer, uuid, text, text, date, date, boolean) to authenticated, service_role;
grant execute on function public.admin_participants(integer, integer, text, text, text, boolean, text, text, text) to authenticated, service_role;
grant execute on function public.admin_participant_detail(uuid) to authenticated, service_role;
grant execute on function public.admin_attempt_detail(uuid) to authenticated, service_role;
grant execute on function public.admin_exam_item_stats(uuid) to authenticated, service_role;
grant execute on function public.admin_question_analysis(uuid) to authenticated, service_role;
grant execute on function public.admin_practice_overview() to authenticated, service_role;
grant execute on function public.admin_stats(date, date, text, boolean) to authenticated, service_role;
