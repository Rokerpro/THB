-- Problems that users report in questions and tasks. Read them in the Supabase dashboard.
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question_id uuid references public.questions (id) on delete cascade,
  task_id uuid references public.tasks (id) on delete cascade,
  note text not null check (length(note) between 1 and 1000),
  created_at timestamptz not null default now(),
  check (num_nonnulls(question_id, task_id) = 1),
  -- One report per user and item, so nobody can fill the table.
  unique (user_id, question_id),
  unique (user_id, task_id)
);
create index on public.reports (question_id);
create index on public.reports (task_id);

alter table public.reports enable row level security;
revoke all on public.reports from anon, authenticated;
grant insert (question_id, task_id, note) on public.reports to authenticated;
grant all on public.reports to service_role;
create policy "insert own" on public.reports for insert to authenticated
  with check (user_id = (select auth.uid()));
