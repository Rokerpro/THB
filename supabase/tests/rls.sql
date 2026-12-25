-- RLS self-check. Always ends in an error so nothing is kept: "RLS_OK" means it passed.
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  v uuid;
  n integer;
begin
  insert into auth.users (id) values (a), (b);
  insert into public.videos (youtube_id) values ('rls-selfcheck') returning id into v;
  update public.videos set created_by = b where id = v;
  insert into public.videos (youtube_id, created_by) values ('rls-own', a);
  insert into public.progress (user_id, video_id) values (b, v);

  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);

  select count(*) into n from public.videos where id = v;
  assert n = 1, 'logged-in user cannot read videos';
  select count(*) into n from public.progress;
  assert n = 0, 'user sees another user''s progress';
  update public.progress set completed = true;
  get diagnostics n = row_count;
  assert n = 0, 'user updated another user''s progress';
  delete from public.progress;
  get diagnostics n = row_count;
  assert n = 0, 'user deleted another user''s progress';
  insert into public.progress (video_id) values (v);
  delete from public.progress;
  get diagnostics n = row_count;
  assert n = 1, 'user cannot delete own progress';

  begin
    insert into public.progress (user_id, video_id) values (b, v);
    assert false, 'user wrote a row as someone else';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.videos (youtube_id) values ('rls-forbidden');
    assert false, 'user wrote content';
  exception when insufficient_privilege then null;
  end;

  update public.videos set listed = false;
  get diagnostics n = row_count;
  assert n = 1, 'user must be able to hide their own courses, and only those';
  begin
    update public.videos set title = 'x' where youtube_id = 'rls-own';
    assert false, 'user changed content';
  exception when insufficient_privilege then null;
  end;

  set local role anon;
  begin
    perform 1 from public.videos;
    assert false, 'logged-out visitor can read videos';
  exception when insufficient_privilege then null;
  end;

  raise exception 'RLS_OK';
end $$;
