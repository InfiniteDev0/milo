-- How you said you were feeling that day (the phone's morning check-in): amazing, good, okay, tired or low.
-- Null when you weren't asked or skipped it. Milo goes gentler on a tired or low day.

alter table public.days
  add column if not exists feeling text
    check (feeling in ('amazing', 'good', 'okay', 'tired', 'low'));
