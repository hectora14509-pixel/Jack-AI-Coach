-- Identity: profiles, goals, preferences

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  display_name text,
  avatar_url text,
  date_of_birth date,
  sex text check (sex in ('male', 'female', 'other', 'prefer_not_to_say')),
  height_cm numeric(5, 1),
  experience_level text check (experience_level in ('beginner', 'intermediate', 'advanced')) default 'beginner',
  onboarding_completed boolean not null default false,
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Goals: a user may have goal history, but only one active goal at a time.
create table public.user_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  goal_type text not null check (
    goal_type in ('lose_weight', 'gain_muscle', 'maintain', 'improve_endurance', 'general_health')
  ),
  target_weight_kg numeric(5, 1),
  target_date date,
  activity_level text check (
    activity_level in ('sedentary', 'light', 'moderate', 'active', 'very_active')
  ) default 'moderate',
  workouts_per_week smallint check (workouts_per_week between 1 and 7) default 3,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index user_goals_one_active_per_user
  on public.user_goals (user_id)
  where (is_active);

alter table public.user_goals enable row level security;

create policy "user_goals_owner_all" on public.user_goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create trigger user_goals_set_updated_at
  before update on public.user_goals
  for each row execute function public.set_updated_at();

-- Preferences: 1:1 with profile.
create table public.user_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  preferred_workout_time text check (
    preferred_workout_time in ('morning', 'afternoon', 'evening', 'flexible')
  ) default 'flexible',
  equipment_access text[] not null default '{bodyweight}',
  units text not null check (units in ('metric', 'imperial')) default 'imperial',
  coach_voice_enabled boolean not null default true,
  coach_tone text not null check (coach_tone in ('encouraging', 'direct', 'playful')) default 'encouraging',
  notification_opt_in boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_preferences enable row level security;

create policy "user_preferences_owner_all" on public.user_preferences
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create trigger user_preferences_set_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

-- Auto-provision profile + default preferences whenever a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');

  insert into public.user_preferences (user_id)
  values (new.id);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
