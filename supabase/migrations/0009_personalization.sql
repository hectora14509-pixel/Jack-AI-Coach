-- Adaptive Personalization Engine
-- coaching_signals is an append-only nightly snapshot (so trends can be
-- charted, not just the latest value). adaptation_events is the audit trail
-- of what the engine changed and why, so Jack can explain adjustments and we
-- can debug the engine's decisions later.

create table public.coaching_signals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  computed_at timestamptz not null default now(),
  adherence_pct numeric(5, 2) check (adherence_pct between 0 and 100),
  performance_trend text check (performance_trend in ('improving', 'plateau', 'regressing')),
  weight_trend_delta_kg numeric(5, 2),
  calorie_adherence_pct numeric(5, 2) check (calorie_adherence_pct between 0 and 100),
  skipped_workouts_streak smallint not null default 0,
  churn_risk text check (churn_risk in ('low', 'medium', 'high')) default 'low',
  deload_recommended boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.coaching_signals enable row level security;

create policy "coaching_signals_owner_select" on public.coaching_signals
  for select using (auth.uid() = user_id);

create index coaching_signals_user_computed_idx on public.coaching_signals (user_id, computed_at desc);

create table public.adaptation_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  coaching_signal_id uuid references public.coaching_signals (id) on delete set null,
  event_type text not null check (
    event_type in (
      'workout_volume_adjusted', 'nutrition_target_adjusted', 'deload_triggered',
      'program_regenerated', 'tone_adjusted'
    )
  ),
  description text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.adaptation_events enable row level security;

create policy "adaptation_events_owner_select" on public.adaptation_events
  for select using (auth.uid() = user_id);

create index adaptation_events_user_created_idx on public.adaptation_events (user_id, created_at desc);
