-- Deleting an account deletes its generations too, so without this a new account with the same email
-- would get another free course. A hash, so that the email itself is gone. Server only: no policies.
create table public.used_free_courses (email_hash bytea primary key);
alter table public.used_free_courses enable row level security;
revoke all on public.used_free_courses from anon, authenticated;
grant all on public.used_free_courses to service_role;

-- Same as before, plus the check for a deleted account. Definer rights, to read the email in auth.users.
create or replace function public.has_free_course(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.used_free_courses f
    join auth.users u on f.email_hash = sha256(convert_to(lower(u.email), 'UTF8'))
    where u.id = p_user_id
  ) and (
    select count(*) < 3 and coalesce(bool_and(
      v.status = 'failed' or (v.status = 'pending' and g.created_at <= now() - interval '10 minutes')
    ), true)
    from public.generations g
    join public.videos v on v.id = g.video_id
    where g.user_id = p_user_id and not g.own_key
  );
$$;

-- Call this right before deleting the user.
create function public.remember_free_course(p_user_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.used_free_courses (email_hash)
  select sha256(convert_to(lower(u.email), 'UTF8')) from auth.users u
  where u.id = p_user_id and u.email is not null and not public.has_free_course(p_user_id)
  on conflict do nothing;
$$;
revoke execute on function public.remember_free_course from public, anon, authenticated;
grant execute on function public.remember_free_course to service_role;
