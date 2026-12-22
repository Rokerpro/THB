-- claim_video self-check. Always ends in an error so nothing is kept: "CLAIM_OK" means it passed.
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  first record;
  r record;
begin
  insert into auth.users (id) values (a), (b);
  set local role service_role;

  select * into first from public.claim_video('claim-test1', a);
  assert first.result = 'claimed' and first.status = 'pending', 'new video is not claimed';
  select * into r from public.claim_video('claim-test1', b);
  assert r.result = 'exists' and r.id = first.id, 'video in progress was claimed twice';

  update public.videos set status = 'failed' where id = first.id;
  select * into r from public.claim_video('claim-test1', b);
  assert r.result = 'claimed' and r.status = 'pending', 'failed video cannot be retried';

  update public.generations set created_at = now() - interval '11 minutes' where video_id = first.id;
  select * into r from public.claim_video('claim-test1', a);
  assert r.result = 'claimed', 'dead run is not taken over';

  update public.videos set status = 'ready' where id = first.id;
  -- User a has 2 runs so far. Three more reach the limit of 5.
  for i in 2..4 loop
    select * into r from public.claim_video('claim-test' || i, a);
    assert r.result = 'claimed', 'limited too early';
  end loop;
  select * into r from public.claim_video('claim-test5', a);
  assert r.result = 'rate-limited', 'limit is not applied';
  assert not exists (select 1 from public.videos where youtube_id = 'claim-test5'), 'limited video left a row';
  select * into r from public.claim_video('claim-test1', a);
  assert r.result = 'exists', 'a ready video must open even at the limit';
  update public.generations set created_at = now() - interval '25 hours' where user_id = a;
  select * into r from public.claim_video('claim-test5', a);
  assert r.result = 'claimed', 'limit does not expire';

  set local role authenticated;
  begin
    perform public.claim_video('claim-test6', a);
    assert false, 'user can call claim_video directly';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.generations;
    assert false, 'user can read generations';
  exception when insufficient_privilege then null;
  end;

  raise exception 'CLAIM_OK';
end $$;
