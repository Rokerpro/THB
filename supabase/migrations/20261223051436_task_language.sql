alter table public.tasks
  add column language text not null default 'javascript' check (language in ('javascript', 'python'));
