-- Аналитика лендинга «Падар».
-- Supabase → SQL Editor → New query → вставить всё → Run.

create table if not exists public.events (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  type        text not null check (type in ('visit', 'scene', 'leave')),
  session_id  text not null check (char_length(session_id) <= 64),
  visitor_id  text check (char_length(visitor_id) <= 64),
  is_returning boolean,
  scene       smallint check (scene between 0 and 20),
  duration    integer check (duration between 0 and 86400),
  music       boolean,
  referrer    text check (char_length(referrer) <= 120),
  lang        text check (char_length(lang) <= 16),
  tz          text check (char_length(tz) <= 48),
  screen      text check (char_length(screen) <= 16),
  device      text check (char_length(device) <= 16),
  browser     text check (char_length(browser) <= 16),
  os          text check (char_length(os) <= 16)
);
create index if not exists events_created_at_idx on public.events (created_at desc);

alter table public.events enable row level security;

-- посетители сайта (anon) могут только добавлять события
drop policy if exists "anon insert" on public.events;
create policy "anon insert" on public.events
  for insert to anon with check (created_at > now() - interval '1 minute');

-- читать может только владелец (вы, через analytics.html).
-- ЗАМЕНИТЕ адрес ниже на email пользователя, которого создадите в Authentication → Users.
drop policy if exists "owner read" on public.events;
create policy "owner read" on public.events
  for select to authenticated
  using ((auth.jwt() ->> 'email') = 'ВАШ_EMAIL@example.com');

grant insert on public.events to anon;
grant select on public.events to authenticated;
