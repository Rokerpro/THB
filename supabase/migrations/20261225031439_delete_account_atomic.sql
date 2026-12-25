-- Failed free tries cost money too, so remember how many runs a deleted account had. 3 means none are left.
alter table public.used_free_courses add column runs integer not null default 3;

create or replace function public.has_free_course(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select count(*) + coalesce((
    select f.runs from public.used_free_courses f
    join auth.users u on f.email_hash = sha256(convert_to(lower(u.email), 'UTF8'))
    where u.id = p_user_id
  ), 0) < 3 and coalesce(bool_and(
    v.status = 'failed' or (v.status = 'pending' and g.created_at <= now() - interval '10 minutes')
  ), true)
  from public.generations g
  join public.videos v on v.id = g.video_id
  where g.user_id = p_user_id and not g.own_key;
$$;

-- Remembers the runs and deletes the user in one step.
create function public.delete_account(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- The same lock as claim_video, so no run can start in between.
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  insert into public.used_free_courses as f (email_hash, runs)
  select sha256(convert_to(lower(u.email), 'UTF8')),
    case when public.has_free_course(p_user_id) then count(*) else 3 end
  from auth.users u
  join public.generations g on g.user_id = u.id and not g.own_key
  where u.id = p_user_id and u.email is not null
  group by u.email
  on conflict (email_hash) do update set runs = least(3, f.runs + excluded.runs);

  delete from auth.users where id = p_user_id;
end $$;
revoke execute on function public.delete_account from public, anon, authenticated;
grant execute on function public.delete_account to service_role;
drop function public.remember_free_course(uuid);
