-- One row per generation run. Used for the rate limit and to find runs that died.
create table public.generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  video_id uuid not null references public.videos (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index on public.generations (user_id, created_at);
create index on public.generations (video_id, created_at);

-- Server only: RLS is on, without policies.
alter table public.generations enable row level security;
revoke all on public.generations from anon, authenticated;
grant all on public.generations to service_role;

-- Decides in one step who generates a video, so two requests can never both pay for it.
-- result: 'claimed' (the caller must generate it), 'exists' (ready or in progress) or 'rate-limited'.
create function public.claim_video(p_youtube_id text, p_user_id uuid)
returns table (id uuid, status text, result text)
language plpgsql
set search_path = ''
as $$
declare
  v public.videos;
begin
  -- One claim at a time per user, so parallel requests cannot pass the limit together.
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

  if (select count(*) from public.generations g
      where g.user_id = p_user_id and g.created_at > now() - interval '24 hours') >= 5 then
    -- Drop the row if this call created it: nothing will ever generate it.
    delete from public.videos where videos.id = v.id
      and not exists (select 1 from public.generations g where g.video_id = v.id);
    return query select null::uuid, null::text, 'rate-limited';
    return;
  end if;

  insert into public.generations (user_id, video_id) values (p_user_id, v.id);
  update public.videos set status = 'pending' where videos.id = v.id;
  return query select v.id, 'pending', 'claimed';
end $$;

revoke execute on function public.claim_video from public, anon, authenticated;
grant execute on function public.claim_video to service_role;
