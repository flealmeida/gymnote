begin;
insert into auth.users (id) values ('00000000-0000-4000-8000-000000000101'), ('00000000-0000-4000-8000-000000000102');
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000101', true);
insert into public.profiles (id,name) values ((select auth.uid()),'RLS test');
insert into public.exercises (user_id,id,name,split,image_url) values ((select auth.uid()),'rls-test','Test exercise','Back','/test.webp');
insert into public.logs (user_id,exercise_id,date,max_kg,reps) values ((select auth.uid()),'rls-test','2026-12-01',50,8);
insert into public.logs (user_id,exercise_id,date,max_kg,reps) values ((select auth.uid()),'rls-test','2026-12-01',55,9)
on conflict (user_id,exercise_id,date) do update set max_kg = excluded.max_kg, reps = excluded.reps;
insert into storage.objects (bucket_id,name) values ('exercise-images','00000000-0000-4000-8000-000000000101/rls-test.webp');
do $$ begin
  if (select count(*) from public.logs) <> 1 or (select max_kg from public.logs) <> 55 then raise exception 'Daily upsert failed'; end if;
end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000102', true);
do $$ begin
  if exists(select from public.profiles) or exists(select from public.exercises) or exists(select from public.logs) then raise exception 'Cross-user read leak'; end if;
  if exists(select from storage.objects where bucket_id='exercise-images') then raise exception 'Private image leak'; end if;
  begin
    insert into public.exercises (user_id,id,name,split,image_url) values ('00000000-0000-4000-8000-000000000101','attack','Attack','Back','/test.webp');
    raise exception 'Cross-user exercise insert allowed';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.logs (user_id,exercise_id,date,max_kg,reps) values ('00000000-0000-4000-8000-000000000101','rls-test','2026-12-02',55,9);
    raise exception 'Cross-user log insert allowed';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.logs (user_id,exercise_id,date,max_kg,reps) values ((select auth.uid()),'rls-test','2026-12-02',55,9);
    raise exception 'Cross-user exercise reference allowed';
  exception when foreign_key_violation then null; end;
  begin
    insert into storage.objects (bucket_id,name) values ('exercise-images','00000000-0000-4000-8000-000000000101/attack.webp');
    raise exception 'Cross-user image upload allowed';
  exception when insufficient_privilege then null; end;
end $$;
update public.logs set max_kg=999;
delete from public.logs;
select public.reorder_gym_exercises('[{"id":"rls-test","sort_order":999}]');
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000101', true);
do $$ begin
  if (select max_kg from public.logs) <> 55 then raise exception 'Cross-user update/delete allowed'; end if;
  if (select sort_order from public.exercises) <> 0 then raise exception 'Cross-user reorder allowed'; end if;
  begin
    update public.logs set user_id='00000000-0000-4000-8000-000000000102';
    raise exception 'Ownership reassignment allowed';
  exception when insufficient_privilege then null; end;
  begin
    update public.logs set reps=0;
    raise exception 'Invalid reps allowed';
  exception when check_violation then null; end;
end $$;
set local role anon;
do $$ begin
  begin perform * from public.logs; raise exception 'Anonymous log read allowed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
select 'PASS: owner isolation, private uploads, daily upserts, foreign keys, checks, reorder and anonymous access' as result;
rollback;
