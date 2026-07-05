-- Daily check-ins: subjective signals (mood, sleep, energy, motivation) that
-- feed the Adaptive Personalization Engine alongside objective logs.

create table public.daily_check_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  check_in_date date not null default current_date,
  mood smallint check (mood between 1 and 5),
  energy smallint check (energy between 1 and 5),
  motivation smallint check (motivation between 1 and 5),
  sleep_hours numeric(3, 1) check (sleep_hours between 0 and 24),
  sleep_quality smallint check (sleep_quality between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, check_in_date)
);

alter table public.daily_check_ins enable row level security;

create policy "daily_check_ins_owner_all" on public.daily_check_ins
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index daily_check_ins_user_date_idx on public.daily_check_ins (user_id, check_in_date desc);

create trigger daily_check_ins_set_updated_at
  before update on public.daily_check_ins
  for each row execute function public.set_updated_at();
