begin;
insert into auth.users (id) values ('00000000-0000-4000-8000-000000000201'),('00000000-0000-4000-8000-000000000202');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000201',true);
insert into public.exercises (user_id,id,name,split,image_url) values
((select auth.uid()),'custom-test-press','Press','Chest','/test.webp'),
((select auth.uid()),'custom-test-row','Row','Back','/test.webp');
insert into public.logs (user_id,exercise_id,date,max_kg,reps) values ((select auth.uid()),'custom-test-press','2026-12-01',50,8);
select public.save_custom_split('00000000-0000-4000-8000-000000000211','Upper body',array['custom-test-press','custom-test-row']);
do $$ begin
  if (select count(*) from public.exercises)<>2 or (select count(*) from public.logs)<>1 then raise exception 'Split duplicated exercise or log'; end if;
  if (select array_agg(exercise_id order by sort_order) from public.custom_split_exercises) <> array['custom-test-press','custom-test-row'] then raise exception 'Membership order lost'; end if;
end $$;
select public.save_custom_split('00000000-0000-4000-8000-000000000211','Pull mix',array['custom-test-row']);
do $$ begin
  begin
    perform public.save_custom_split('00000000-0000-4000-8000-000000000211','Bad update',array['missing-exercise']);
    raise exception 'Invalid membership accepted';
  exception when foreign_key_violation then null; end;
  if (select name from public.custom_splits)<>'Pull mix' or (select count(*) from public.custom_split_exercises)<>1 then raise exception 'Failed update was not atomic'; end if;
  begin
    perform public.save_custom_split('00000000-0000-4000-8000-000000000212','PULL MIX',array[]::text[]);
    raise exception 'Duplicate split name accepted';
  exception when unique_violation then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000202',true);
do $$ begin
  if exists(select from public.custom_splits) or exists(select from public.custom_split_exercises) then raise exception 'Custom split read leak'; end if;
  begin
    insert into public.custom_split_exercises (user_id,split_id,exercise_id) values ('00000000-0000-4000-8000-000000000201','00000000-0000-4000-8000-000000000211','custom-test-row');
    raise exception 'Cross-owner membership accepted';
  exception when insufficient_privilege then null; end;
  begin
    perform public.save_custom_split('00000000-0000-4000-8000-000000000213','Stolen exercise',array['custom-test-press']);
    raise exception 'RPC accepted another users exercise';
  exception when foreign_key_violation then null; end;
  if exists(select from public.custom_splits) then raise exception 'Failed RPC left an orphan split'; end if;
end $$;
update public.custom_splits set name='Hacked';
delete from public.custom_split_exercises;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000201',true);
do $$ begin
  if (select name from public.custom_splits)<>'Pull mix' or (select count(*) from public.custom_split_exercises)<>1 then raise exception 'Cross-owner mutation allowed'; end if;
  if (select split from public.exercises where id='custom-test-press')<>'Chest' or (select count(*) from public.logs)<>1 then raise exception 'Source exercise or history modified'; end if;
end $$;
set local role anon;
do $$ begin
  begin perform public.save_custom_split('00000000-0000-4000-8000-000000000214','Anonymous',array[]::text[]); raise exception 'Anonymous RPC allowed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
select 'PASS: shared exercise identity, atomic replacement, unique names, private membership, owner FKs and anonymous RPC denial' as result;
rollback;
