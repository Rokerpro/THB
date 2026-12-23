-- True if the user, and not the site, paid for the run.
alter table public.generations add column own_key boolean not null default false;

-- Each user gets one course on the site's key. A failed or dead run does not use it up, but it still
-- costs money, so the third try is the last.
create function public.has_free_course(p_user_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select count(*) < 3 and coalesce(bool_and(
    v.status = 'failed' or (v.status = 'pending' and g.created_at <= now() - interval '10 minutes')
  ), true)
  from public.generations g
  join public.videos v on v.id = g.video_id
  where g.user_id = p_user_id and not g.own_key;
$$;

revoke execute on function public.has_free_course from public, anon, authenticated;
grant execute on function public.has_free_course to service_role;

-- Same as before, but the free course replaces the daily limit, and a user's own key has no limit.
-- result: 'claimed' (the caller must generate it), 'exists' (ready or in progress) or 'needs-key'.
drop function public.claim_video(text, uuid);
create function public.claim_video(p_youtube_id text, p_user_id uuid, p_own_key boolean)
returns table (id uuid, status text, result text)
language plpgsql
set search_path = ''
as $$
declare
  v public.videos;
begin
  -- One claim at a time per user, so parallel requests cannot share the free course.
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  insert into public.videos (youtube_id, created_by) values (p_youtube_id, p_user_id)
    on conflict (youtube_id) do nothing;
  select * into v from public.videos where videos.youtube_id = p_youtube_id for update;

  -- A run cannot outlive the route's maxDuration (5 minutes), so an older pending one is dead.
  if v.status = 'ready' or (v.status = 'pending' and exists (
    select 1 from public.generations g
    where g.video_id = v.id and g.created_at > now() - interval '10 minutes'
  )) then
    return query select v.id, v.status, 'exists';
    return;
  end if;

  if not p_own_key and not public.has_free_course(p_user_id) then
    -- Drop the row if this call created it: nothing will ever generate it.
    delete from public.videos where videos.id = v.id
      and not exists (select 1 from public.generations g where g.video_id = v.id);
    return query select null::uuid, null::text, 'needs-key';
    return;
  end if;

  insert into public.generations (user_id, video_id, own_key) values (p_user_id, v.id, p_own_key);
  update public.videos set status = 'pending' where videos.id = v.id;
  return query select v.id, 'pending', 'claimed';
end $$;

revoke execute on function public.claim_video from public, anon, authenticated;
grant execute on function public.claim_video to service_role;
