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

  assert public.has_free_course(a), 'new user has no free course';
  select * into first from public.claim_video('claim-test1', a, false);
  assert first.result = 'claimed' and first.status = 'pending', 'new video is not claimed';
  assert not public.has_free_course(a), 'free course is not used up while it is built';
  select * into r from public.claim_video('claim-test1', b, false);
  assert r.result = 'exists' and r.id = first.id, 'video in progress was claimed twice';
  assert public.has_free_course(b), 'opening a video used up the free course';

  update public.generations set created_at = now() - interval '11 minutes' where video_id = first.id;
  select * into r from public.claim_video('claim-test1', a, false);
  assert r.result = 'claimed', 'dead run is not taken over';
  update public.videos set status = 'failed' where id = first.id;
  select * into r from public.claim_video('claim-test1', a, false);
  assert r.result = 'claimed' and r.status = 'pending', 'failed video cannot be retried';
  update public.videos set status = 'failed' where id = first.id;
  select * into r from public.claim_video('claim-test1', a, false);
  assert r.result = 'needs-key', 'failed runs are free without end';
  assert exists (select 1 from public.videos where id = first.id), 'failed video was deleted';

  select * into r from public.claim_video('claim-test2', b, false);
  update public.videos set status = 'ready' where id = r.id;
  select * into r from public.claim_video('claim-test3', b, false);
  assert r.result = 'needs-key', 'second course is free';
  assert not exists (select 1 from public.videos where youtube_id = 'claim-test3'), 'refused video left a row';
  select * into r from public.claim_video('claim-test2', b, false);
  assert r.result = 'exists', 'a ready video must open without a key';
  for i in 3..9 loop
    select * into r from public.claim_video('claim-test' || i, b, true);
    assert r.result = 'claimed', 'own key is limited';
  end loop;

  set local role authenticated;
  begin
    perform public.claim_video('claim-test10', a, true);
    assert false, 'user can call claim_video directly';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.has_free_course(a);
    assert false, 'user can call has_free_course directly';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.generations;
    assert false, 'user can read generations';
  exception when insufficient_privilege then null;
  end;

  raise exception 'CLAIM_OK';
end $$;
