-- Self-check for reports and deleted accounts. Always ends in an error so nothing is kept: "DELETE_OK" means it passed.
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  c uuid := gen_random_uuid();
  again uuid := gen_random_uuid();
  first record;
  q uuid;
  n integer;
begin
  insert into auth.users (id, email) values
    (a, 'Delete-Test@example.com'), (b, 'delete-other@example.com'), (c, 'delete-failed@example.com');
  set local role service_role;
  assert public.has_free_course(a) and public.has_free_course(b), 'new users have no free course';
  select * into first from public.claim_video('delete-test1', a, false);
  assert not public.has_free_course(a), 'free course is not used up';
  update public.videos set created_by = a, status = 'ready' where id = first.id;
  insert into public.chapters (video_id, position, title, summary, start_seconds, end_seconds, checkpoint_seconds)
    values (first.id, 0, 't', 's', 0, 10, 10);
  insert into public.questions (chapter_id, prompt, options, correct_index, explanation)
    select id, 'p', '["a","b","c","d"]', 0, 'e' from public.chapters where video_id = first.id returning id into q;

  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  insert into public.reports (question_id, note) values (q, 'wrong');
  begin
    insert into public.reports (question_id, note) values (q, 'again');
    assert false, 'user reported the same question twice';
  exception when unique_violation then null;
  end;
  begin
    insert into public.reports (user_id, question_id, note) values (b, q, 'x');
    assert false, 'user reported as someone else';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.reports;
    assert false, 'user can read reports';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.has_free_course(b);
    assert false, 'user can call has_free_course';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.delete_account(b);
    assert false, 'user can delete someone else';
  exception when insufficient_privilege then null;
  end;

  set local role service_role;
  perform public.delete_account(a);
  perform public.delete_account(b);
  select count(*) into n from public.reports where question_id = q;
  assert n = 0, 'report outlived its user';
  assert exists (select 1 from public.videos where id = first.id and created_by is null), 'course did not stay without a builder';

  -- One failed run per account: the third account with this email has used all three.
  for i in 1..3 loop
    assert public.has_free_course(c), 'failed runs were counted twice';
    select * into first from public.claim_video('delete-test2', c, false);
    update public.videos set status = 'failed' where id = first.id;
    perform public.delete_account(c);
    reset role;
    assert not exists (select 1 from auth.users where id = c), 'user was not deleted';
    insert into auth.users (id, email) values (c, 'delete-failed@example.com');
    set local role service_role;
  end loop;
  assert not public.has_free_course(c), 'deleting the account reset the failed runs';

  reset role;
  insert into auth.users (id, email) values (again, 'delete-test@example.com'), (b, 'delete-other@example.com');
  set local role service_role;
  assert not public.has_free_course(again), 'a new account got a second free course';
  assert public.has_free_course(b), 'an unused free course was lost';
  raise exception 'DELETE_OK';
end $$;
