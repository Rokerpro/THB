-- Whether the library shows the course. The user who built it decides, and can change nothing else on the row.
alter table public.videos add column listed boolean not null default true;
grant update (listed) on public.videos to authenticated;
create policy "update own" on public.videos for update to authenticated
  using (created_by = (select auth.uid())) with check (created_by = (select auth.uid()));
