-- 16: Ishtirokchining "parolni unutdim" so'rovlari. Admin panelda administrator va superadmin ko'radi va hal qiladi.
-- Jadvalga faqat server (service_role) kiradi: so'rovni /start amali yozadi, panel sahifasi administrator tekshiruvidan keyin o'qiydi.
create table public.password_requests (
  id uuid primary key default gen_random_uuid(),
  -- topilgan hisob (telefon + ism mos kelgan bo'lsa); topilmasa null (administrator rad etadi)
  user_id uuid references auth.users (id) on delete cascade,
  phone text not null check (phone ~ '^\+998[0-9]{9}$'),
  full_name text not null check (char_length(full_name) between 1 and 100),
  status text not null default 'open' check (status in ('open', 'done', 'rejected')),
  handled_by uuid references auth.users (id) on delete set null,
  handled_at timestamptz,
  created_at timestamptz not null default now()
);
create index password_requests_status_idx on public.password_requests (status, created_at desc);
-- Bir odam uchun bitta ochiq so'rov (takror bosganda ro'yxat to'lmaydi)
create unique index password_requests_one_open_idx on public.password_requests (phone, lower(btrim(full_name))) where status = 'open';
alter table public.password_requests enable row level security;
revoke all on public.password_requests from anon, authenticated;
grant all on public.password_requests to service_role;
