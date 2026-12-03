-- An event's colour (a day task with a time: Home's Events and the Calendar). Picked in New / Edit event;
-- the card's edge and its name's badge are drawn in it. Null: the default teal.
-- Run by hand in the Supabase SQL editor, as the others. Until it is, the app saves events without it.

alter table public.day_tasks add column if not exists color text;
