-- The code that passed a task, so the user finds it again on any device. The user writes this row directly,
-- so its size needs a limit.
alter table public.attempts add column code text check (length(code) <= 100000);
