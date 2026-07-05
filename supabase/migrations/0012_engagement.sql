-- Engagement: push notification device tokens and scheduled sends.

create table public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  expo_push_token text not null,
  device_type text check (device_type in ('ios', 'android')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, expo_push_token)
);

alter table public.push_tokens enable row level security;

create policy "push_tokens_owner_all" on public.push_tokens
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create trigger push_tokens_set_updated_at
  before update on public.push_tokens
  for each row execute function public.set_updated_at();

-- Written by backend jobs (daily coaching nudges, streak-risk alerts, etc.);
-- readable by the owner so the app can reflect upcoming/sent reminders.
create table public.notification_schedule (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  notification_type text not null check (
    notification_type in (
      'daily_coaching', 'workout_reminder', 'habit_reminder', 'streak_risk',
      'achievement_unlocked', 're_engagement'
    )
  ),
  scheduled_for timestamptz not null,
  status text not null check (status in ('pending', 'sent', 'cancelled')) default 'pending',
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.notification_schedule enable row level security;

create policy "notification_schedule_owner_select" on public.notification_schedule
  for select using (auth.uid() = user_id);

create index notification_schedule_user_scheduled_idx on public.notification_schedule (user_id, scheduled_for);
