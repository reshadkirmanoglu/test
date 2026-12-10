-- ATROQ EDUNEX — Supabase Postgres Schema & Row-Level Security (RLS)
-- Project: atroq-edunex (csgqtfxpkrrgbtvznztp)

-- 1. PROFILES (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default 'İstifadəçi',
  role text not null default 'teacher' check (role in ('teacher', 'student', 'admin')),
  school text default '',
  phone text default '',
  is_pro boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_public_teachers_or_self" on public.profiles;
create policy "profiles_select_public_teachers_or_self"
  on public.profiles for select
  to anon, authenticated
  using (
    role = 'teacher'
    or (select auth.uid()) = id
  );

drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self"
  on public.profiles for insert
  to authenticated
  with check (
    (select auth.uid()) = id
    and role in ('teacher', 'student')
  );

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and role in ('teacher', 'student')
  );

-- Auto-create profile when a new auth user signs up (never grants admin from user_metadata)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'role', 'teacher');
  if requested_role not in ('teacher', 'student') then
    requested_role := 'teacher';
  end if;

  insert into public.profiles (id, email, full_name, role, school)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(coalesce(new.email, 'İstifadəçi'), '@', 1)),
    requested_role,
    coalesce(new.raw_user_meta_data->>'school', '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. TESTS
create table if not exists public.tests (
  id text primary key,
  teacher_id uuid references auth.users(id) on delete set null,
  teacher_name text not null default 'Nərmin Məmmədova',
  title text not null,
  subject text not null default 'Riyaziyyat',
  grade_group text not null default '9-cu sinif',
  exam_model text not null default 'Buraxılış imtahanı',
  duration_minutes integer not null default 45,
  share_code text unique,
  is_published boolean not null default true,
  is_paid boolean not null default false,
  questions_json jsonb not null default '[]'::jsonb,
  meta_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tests_teacher_id on public.tests(teacher_id);
create index if not exists idx_tests_share_code on public.tests(share_code);
create index if not exists idx_tests_created_at on public.tests(created_at desc);

alter table public.tests enable row level security;

drop policy if exists "tests_select_published_or_owner" on public.tests;
create policy "tests_select_published_or_owner"
  on public.tests for select
  to anon, authenticated
  using (
    is_published = true
    or (select auth.uid()) = teacher_id
  );

drop policy if exists "tests_insert_authenticated" on public.tests;
create policy "tests_insert_authenticated"
  on public.tests for insert
  to authenticated
  with check (
    teacher_id is null
    or (select auth.uid()) = teacher_id
  );

drop policy if exists "tests_update_owner" on public.tests;
create policy "tests_update_owner"
  on public.tests for update
  to authenticated
  using ((select auth.uid()) = teacher_id)
  with check ((select auth.uid()) = teacher_id);

drop policy if exists "tests_delete_owner" on public.tests;
create policy "tests_delete_owner"
  on public.tests for delete
  to authenticated
  using ((select auth.uid()) = teacher_id);

-- 3. TEST SESSIONS (Results)
create table if not exists public.test_sessions (
  id text primary key,
  test_id text references public.tests(id) on delete cascade,
  student_id uuid references auth.users(id) on delete set null,
  student_name text not null,
  score numeric not null default 0,
  max_score numeric not null default 100,
  percentage numeric not null default 0,
  answers_json jsonb not null default '{}'::jsonb,
  completed_at timestamptz not null default now()
);

create index if not exists idx_test_sessions_test_id on public.test_sessions(test_id);
create index if not exists idx_test_sessions_student_id on public.test_sessions(student_id);
create index if not exists idx_test_sessions_completed_at on public.test_sessions(completed_at desc);

alter table public.test_sessions enable row level security;

drop policy if exists "sessions_select_public_demo" on public.test_sessions;
create policy "sessions_select_public_demo"
  on public.test_sessions for select
  to anon, authenticated
  using (true);

drop policy if exists "sessions_insert_public_or_student" on public.test_sessions;
create policy "sessions_insert_public_or_student"
  on public.test_sessions for insert
  to anon, authenticated
  with check (
    student_id is null
    or (select auth.uid()) = student_id
  );

-- 4. EDUCATIONAL MEDIA (Reels & Video Lessons)
create table if not exists public.educational_media (
  id text primary key,
  teacher_id uuid references auth.users(id) on delete set null,
  teacher_name text not null,
  title text not null,
  subject text not null default 'Riyaziyyat',
  grade text not null default '9-cu sinif',
  format text not null default 'reel' check (format in ('reel', 'long_video')),
  content_type text not null default 'lesson_explanation',
  summary text default '',
  slides_json jsonb not null default '[]'::jsonb,
  video_url text,
  duration_label text not null default '01:00',
  linked_test_id text,
  linked_share_code text,
  likes_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_educational_media_created_at on public.educational_media(created_at desc);
create index if not exists idx_educational_media_teacher_id on public.educational_media(teacher_id);

alter table public.educational_media enable row level security;

drop policy if exists "media_select_all" on public.educational_media;
create policy "media_select_all"
  on public.educational_media for select
  to anon, authenticated
  using (true);

drop policy if exists "media_insert_authenticated" on public.educational_media;
create policy "media_insert_authenticated"
  on public.educational_media for insert
  to authenticated
  with check (
    teacher_id is null
    or (select auth.uid()) = teacher_id
  );

drop policy if exists "media_update_owner" on public.educational_media;
create policy "media_update_owner"
  on public.educational_media for update
  to authenticated
  using ((select auth.uid()) = teacher_id)
  with check ((select auth.uid()) = teacher_id);

drop policy if exists "media_delete_owner" on public.educational_media;
create policy "media_delete_owner"
  on public.educational_media for delete
  to authenticated
  using ((select auth.uid()) = teacher_id);

-- Explicit Data API grants (per Supabase Data API security guidelines)
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.tests, public.test_sessions, public.educational_media to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant insert, update, delete on public.tests, public.educational_media to authenticated;
grant insert on public.test_sessions to anon, authenticated;
