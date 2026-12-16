-- Milo — what you did, and at what time
--
-- `days` knows which tasks were done on a date, and `sessions` knows when a block ran, but nothing keeps the time
-- of day a thing was ticked. Milo needs it to learn your hours: the Next up card suggests what you usually do
-- around now. Each row is an id and a time. No names, no text.
--
--   done   ticked done          start   its clock was started
--   swap   "Not this one"       open    the app was opened
--
-- item_id points at a task, a day task or nothing, so it is not a foreign key: history outlives what it was about.

create table if not exists public.activity (
  id       bigint generated always as identity primary key,
  user_id  uuid not null references auth.users (id) on delete cascade,
  kind     text not null check (kind in ('done', 'start', 'swap', 'open')),
  item_id  uuid,
  block_id uuid,
  at       timestamptz not null default now()
);

create index if not exists activity_user_at_idx on public.activity (user_id, at desc);

alter table public.activity enable row level security;

drop policy if exists "own activity" on public.activity;
create policy "own activity" on public.activity
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
  