-- Lets a user take a video off their list.
grant delete on public.progress to authenticated;
create policy "delete own" on public.progress for delete to authenticated
  using (user_id = (select auth.uid()));
