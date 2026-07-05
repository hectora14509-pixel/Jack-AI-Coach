-- Workouts: shared exercise library + per-user programs, days, and logs.

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  category text not null check (category in ('strength', 'cardio', 'mobility', 'core', 'balance')),
  primary_muscle_group text not null check (
    primary_muscle_group in ('chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'full_body', 'cardio')
  ),
  equipment text[] not null default '{bodyweight}',
  difficulty text not null check (difficulty in ('beginner', 'intermediate', 'advanced')) default 'beginner',
  instructions text,
  video_url text,
  thumbnail_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.exercises enable row level security;

create policy "exercises_readable_by_authenticated" on public.exercises
  for select using (auth.role() = 'authenticated');

create trigger exercises_set_updated_at
  before update on public.exercises
  for each row execute function public.set_updated_at();

-- A program is a multi-week plan assigned to a user (template-based or AI-generated).
create table public.workout_programs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  goal_type text,
  status text not null check (status in ('active', 'completed', 'archived')) default 'active',
  source text not null check (source in ('template', 'ai_generated', 'coach_adjusted')) default 'template',
  start_date date not null default current_date,
  end_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.workout_programs enable row level security;

create policy "workout_programs_owner_all" on public.workout_programs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create trigger workout_programs_set_updated_at
  before update on public.workout_programs
  for each row execute function public.set_updated_at();

-- A single day within a program (e.g. "Push Day").
create table public.workout_days (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.workout_programs (id) on delete cascade,
  day_index smallint not null,
  name text not null,
  day_of_week smallint check (day_of_week between 0 and 6),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (program_id, day_index)
);

alter table public.workout_days enable row level security;

create policy "workout_days_owner_all" on public.workout_days
  for all using (
    exists (
      select 1 from public.workout_programs p
      where p.id = workout_days.program_id and p.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.workout_programs p
      where p.id = workout_days.program_id and p.user_id = auth.uid()
    )
  );

create trigger workout_days_set_updated_at
  before update on public.workout_days
  for each row execute function public.set_updated_at();

-- Prescribed exercises within a workout day.
create table public.workout_day_exercises (
  id uuid primary key default gen_random_uuid(),
  workout_day_id uuid not null references public.workout_days (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id),
  order_index smallint not null,
  target_sets smallint not null default 3,
  target_reps_min smallint,
  target_reps_max smallint,
  target_weight_kg numeric(6, 2),
  rest_seconds smallint not null default 60,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.workout_day_exercises enable row level security;

create policy "workout_day_exercises_owner_all" on public.workout_day_exercises
  for all using (
    exists (
      select 1 from public.workout_days d
      join public.workout_programs p on p.id = d.program_id
      where d.id = workout_day_exercises.workout_day_id and p.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.workout_days d
      join public.workout_programs p on p.id = d.program_id
      where d.id = workout_day_exercises.workout_day_id and p.user_id = auth.uid()
    )
  );

create trigger workout_day_exercises_set_updated_at
  before update on public.workout_day_exercises
  for each row execute function public.set_updated_at();

-- An actual performed (or in-progress) workout session.
create table public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  workout_day_id uuid references public.workout_days (id) on delete set null,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  status text not null check (status in ('in_progress', 'completed', 'skipped')) default 'in_progress',
  perceived_effort smallint check (perceived_effort between 1 and 10),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.workout_logs enable row level security;

create policy "workout_logs_owner_all" on public.workout_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index workout_logs_user_started_idx on public.workout_logs (user_id, started_at desc);

create trigger workout_logs_set_updated_at
  before update on public.workout_logs
  for each row execute function public.set_updated_at();

-- Individual sets performed within a workout log.
create table public.workout_log_sets (
  id uuid primary key default gen_random_uuid(),
  workout_log_id uuid not null references public.workout_logs (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id),
  set_index smallint not null,
  reps_completed smallint,
  weight_kg numeric(6, 2),
  duration_seconds integer,
  created_at timestamptz not null default now()
);

alter table public.workout_log_sets enable row level security;

create policy "workout_log_sets_owner_all" on public.workout_log_sets
  for all using (
    exists (
      select 1 from public.workout_logs l
      where l.id = workout_log_sets.workout_log_id and l.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.workout_logs l
      where l.id = workout_log_sets.workout_log_id and l.user_id = auth.uid()
    )
  );

create index workout_log_sets_log_idx on public.workout_log_sets (workout_log_id);
