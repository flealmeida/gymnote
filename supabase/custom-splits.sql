create table public.custom_splits (
  user_id uuid not null references auth.users(id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 40),
  sort_order integer not null default 0,
  primary key (user_id,id)
);
create unique index custom_splits_owner_name_idx on public.custom_splits (user_id,lower(btrim(name)));
create table public.custom_split_exercises (
  user_id uuid not null,
  split_id uuid not null,
  exercise_id text not null,
  sort_order integer not null default 0,
  primary key (user_id,split_id,exercise_id),
  foreign key (user_id,split_id) references public.custom_splits(user_id,id) on delete cascade,
  foreign key (user_id,exercise_id) references public.exercises(user_id,id) on delete cascade
);
create index custom_split_exercise_owner_idx on public.custom_split_exercises (user_id,exercise_id);
alter table public.custom_splits enable row level security;
alter table public.custom_split_exercises enable row level security;
revoke all on public.custom_splits, public.custom_split_exercises from anon, authenticated;
grant select,insert,update,delete on public.custom_splits, public.custom_split_exercises to authenticated;
create policy custom_splits_owner on public.custom_splits for all to authenticated
using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy custom_split_exercises_owner on public.custom_split_exercises for all to authenticated
using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);

create function public.save_custom_split(p_split_id uuid, p_name text, p_exercise_ids text[]) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare owner uuid := (select auth.uid()); position integer;
begin
  if owner is null then raise insufficient_privilege using message = 'Sign in to save a custom split.'; end if;
  if p_exercise_ids is null or array_position(p_exercise_ids,null) is not null then
    raise check_violation using message = 'Choose valid exercises.';
  end if;
  insert into public.custom_splits (user_id,id,name,sort_order)
    values (owner,p_split_id,btrim(p_name),(select coalesce(max(sort_order),-1)+1 from public.custom_splits where user_id=owner))
    on conflict (user_id,id) do update set name=excluded.name
    returning sort_order into position;
  delete from public.custom_split_exercises where user_id=owner and split_id=p_split_id;
  insert into public.custom_split_exercises (user_id,split_id,exercise_id,sort_order)
    select owner,p_split_id,chosen.exercise_id,(chosen.ordinality-1)::integer
    from unnest(p_exercise_ids) with ordinality as chosen(exercise_id,ordinality);
  return jsonb_build_object('id',p_split_id,'name',btrim(p_name),'order',position,'exercise_ids',to_jsonb(p_exercise_ids));
end;
$$;
revoke all on function public.save_custom_split(uuid,text,text[]) from public, anon, authenticated;
grant execute on function public.save_custom_split(uuid,text,text[]) to authenticated;
