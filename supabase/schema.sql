-- Gym Note: private data owned by the signed-in user.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80)
);
create table public.exercises (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 150),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  split text not null,
  image_url text not null,
  image_path text,
  sort_order integer not null default 0,
  favorite boolean not null default false,
  source_id text,
  source_split text,
  archived boolean not null default false,
  primary key (user_id, id),
  unique (user_id, source_id),
  check (image_path is null or image_path like user_id::text || '/%')
);
create table public.logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_id text not null,
  date date not null,
  max_kg numeric(10,3) not null check (max_kg >= 0),
  reps integer not null check (reps >= 1),
  updated_at timestamptz not null default now(),
  unique (user_id, exercise_id, date),
  foreign key (user_id, exercise_id) references public.exercises(user_id, id) on delete cascade
);
create index logs_calendar_idx on public.logs (user_id, date desc, updated_at desc);
create function public.reorder_gym_exercises(items jsonb) returns void
language sql security invoker set search_path = '' as $$
  update public.exercises as e set sort_order = item.sort_order
  from jsonb_to_recordset(items) as item(id text, sort_order integer)
  where e.user_id = (select auth.uid()) and e.id = item.id;
$$;
revoke all on function public.reorder_gym_exercises(jsonb) from public, anon, authenticated;
grant execute on function public.reorder_gym_exercises(jsonb) to authenticated;
create function public.stamp_gym_log() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;
revoke all on function public.stamp_gym_log() from public, anon, authenticated;
create trigger stamp_gym_log before update on public.logs
for each row execute function public.stamp_gym_log();

alter table public.profiles enable row level security;
alter table public.exercises enable row level security;
alter table public.logs enable row level security;
revoke all on public.profiles, public.exercises, public.logs from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.exercises, public.logs to authenticated;
create policy profiles_owner on public.profiles for all to authenticated
using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy exercises_owner on public.exercises for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy logs_owner on public.logs for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('exercise-images', 'exercise-images', false, 12582912, array['image/jpeg','image/png','image/webp']);
create policy gym_images_select on storage.objects for select to authenticated
using (bucket_id = 'exercise-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy gym_images_insert on storage.objects for insert to authenticated
with check (bucket_id = 'exercise-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy gym_images_update on storage.objects for update to authenticated
using (bucket_id = 'exercise-images' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'exercise-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy gym_images_delete on storage.objects for delete to authenticated
using (bucket_id = 'exercise-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
