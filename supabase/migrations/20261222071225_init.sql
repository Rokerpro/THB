create table public.videos (
  id uuid primary key default gen_random_uuid(),
  youtube_id text not null unique,
  title text,
  duration_seconds integer,
  transcript jsonb,
  status text not null default 'pending' check (status in ('pending', 'ready', 'failed')),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.videos (created_by, created_at);

create table public.chapters (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.videos (id) on delete cascade,
  position integer not null,
  title text not null,
  summary text not null,
  start_seconds integer not null,
  end_seconds integer not null,
  checkpoint_seconds integer not null,
  unique (video_id, position)
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters (id) on delete cascade,
  type text not null default 'mcq' check (type = 'mcq'),
  prompt text not null,
  options jsonb not null check (jsonb_array_length(options) = 4),
  correct_index integer not null check (correct_index between 0 and 3),
  explanation text not null
);
create index on public.questions (chapter_id);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null unique references public.chapters (id) on delete cascade,
  instructions text not null,
  starter_code text not null,
  solution_code text not null,
  tests jsonb not null,
  estimated_minutes integer not null check (estimated_minutes > 0),
  hints jsonb not null check (jsonb_array_length(hints) = 3)
);

create table public.progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  video_id uuid not null references public.videos (id) on delete cascade,
  current_chapter integer not null default 0,
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (user_id, video_id)
);
create index on public.progress (video_id);

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question_id uuid references public.questions (id) on delete cascade,
  task_id uuid references public.tasks (id) on delete cascade,
  correct boolean not null,
  time_spent_seconds integer not null default 0 check (time_spent_seconds >= 0),
  hints_used integer not null default 0 check (hints_used between 0 and 3),
  created_at timestamptz not null default now(),
  check (num_nonnulls(question_id, task_id) = 1)
);
create index on public.attempts (user_id, created_at);
create index on public.attempts (question_id);
create index on public.attempts (task_id);

alter table public.videos enable row level security;
alter table public.chapters enable row level security;
alter table public.questions enable row level security;
alter table public.tasks enable row level security;
alter table public.progress enable row level security;
alter table public.attempts enable row level security;

-- Explicit grants, so access does not depend on the project's default privileges.
revoke all on public.videos, public.chapters, public.questions, public.tasks,
  public.progress, public.attempts from anon, authenticated;
grant select on public.videos, public.chapters, public.questions, public.tasks to authenticated;
grant select, insert, update on public.progress to authenticated;
grant select, insert on public.attempts to authenticated;
grant all on public.videos, public.chapters, public.questions, public.tasks,
  public.progress, public.attempts to service_role;

-- Content is written only by the server (secret key), so there are no write policies.
create policy "read" on public.videos for select to authenticated using (true);
create policy "read" on public.chapters for select to authenticated using (true);
create policy "read" on public.questions for select to authenticated using (true);
create policy "read" on public.tasks for select to authenticated using (true);

create policy "read own" on public.progress for select to authenticated
  using (user_id = (select auth.uid()));
create policy "insert own" on public.progress for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "update own" on public.progress for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "read own" on public.attempts for select to authenticated
  using (user_id = (select auth.uid()));
create policy "insert own" on public.attempts for insert to authenticated
  with check (user_id = (select auth.uid()));
