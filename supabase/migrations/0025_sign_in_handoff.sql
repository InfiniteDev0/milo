-- 0025 — the phone app's sign-in hand-off. Run by hand in the SQL editor.
--
-- Google and the email link come back to the website's /app-return with a one-time code. Chrome on some
-- phones won't open the app from there, so the page leaves the code here under a random id only the phone
-- knows, and the phone picks it up when you go back to it. The code alone can't sign anyone in (PKCE: it
-- also needs the secret the phone kept), and it's gone once picked up or after 10 minutes.

create table if not exists private.sign_in_handoffs (
  id text primary key check (id ~ '^[0-9a-f]{32,64}$'),
  code text not null check (length(code) <= 512),
  created_at timestamptz not null default now()
);
alter table private.sign_in_handoffs enable row level security;

-- the website leaves a code (and clears out old ones)
create or replace function public.put_sign_in(p_id text, p_code text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from private.sign_in_handoffs where created_at < now() - interval '10 minutes';
  insert into private.sign_in_handoffs (id, code) values (p_id, p_code)
    on conflict (id) do update set code = excluded.code, created_at = now();
$$;

-- the phone picks it up, once
create or replace function public.take_sign_in(p_id text)
returns text
language sql
security definer
set search_path = ''
as $$
  delete from private.sign_in_handoffs
   where id = p_id and created_at > now() - interval '10 minutes'
  returning code;
$$;

revoke all on function public.put_sign_in(text, text) from public;
revoke all on function public.take_sign_in(text) from public;
grant execute on function public.put_sign_in(text, text) to anon, authenticated;
grant execute on function public.take_sign_in(text) to anon, authenticated;
