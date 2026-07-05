-- Progress: weight, body measurements, and progress photos.

create table public.weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  weight_kg numeric(5, 1) not null,
  logged_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.weight_logs enable row level security;

create policy "weight_logs_owner_all" on public.weight_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index weight_logs_user_logged_idx on public.weight_logs (user_id, logged_at desc);

create table public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  measured_at timestamptz not null default now(),
  chest_cm numeric(5, 1),
  waist_cm numeric(5, 1),
  hips_cm numeric(5, 1),
  arm_cm numeric(5, 1),
  thigh_cm numeric(5, 1),
  created_at timestamptz not null default now()
);

alter table public.body_measurements enable row level security;

create policy "body_measurements_owner_all" on public.body_measurements
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index body_measurements_user_measured_idx on public.body_measurements (user_id, measured_at desc);

create table public.progress_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  storage_path text not null,
  pose text check (pose in ('front', 'side', 'back')),
  taken_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.progress_photos enable row level security;

create policy "progress_photos_owner_all" on public.progress_photos
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index progress_photos_user_taken_idx on public.progress_photos (user_id, taken_at desc);
