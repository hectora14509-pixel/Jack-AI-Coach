-- Habits: user-defined habits and their daily completion log.

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  icon text,
  frequency text not null check (frequency in ('daily', 'weekly')) default 'daily',
  target_per_period smallint not null default 1,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.habits enable row level security;

create policy "habits_owner_all" on public.habits
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create trigger habits_set_updated_at
  before update on public.habits
  for each row execute function public.set_updated_at();

create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.habits (id) on delete cascade,
  logged_date date not null default current_date,
  completed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (habit_id, logged_date)
);

alter table public.habit_logs enable row level security;

create policy "habit_logs_owner_all" on public.habit_logs
  for all using (
    exists (
      select 1 from public.habits h
      where h.id = habit_logs.habit_id and h.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.habits h
      where h.id = habit_logs.habit_id and h.user_id = auth.uid()
    )
  );

create index habit_logs_habit_date_idx on public.habit_logs (habit_id, logged_date desc);
