-- Nutrition: shared + user-custom food catalog, meal logs, and daily targets.

create table public.food_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  brand text,
  serving_size_qty numeric(8, 2) not null default 1,
  serving_size_unit text not null default 'g',
  calories numeric(7, 2) not null,
  protein_g numeric(6, 2) not null default 0,
  carbs_g numeric(6, 2) not null default 0,
  fat_g numeric(6, 2) not null default 0,
  fiber_g numeric(6, 2) default 0,
  is_custom boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.food_items enable row level security;

create policy "food_items_select" on public.food_items
  for select using (not is_custom or created_by = auth.uid());

create policy "food_items_insert_own_custom" on public.food_items
  for insert with check (is_custom and created_by = auth.uid());

create policy "food_items_modify_own_custom" on public.food_items
  for update using (is_custom and created_by = auth.uid())
  with check (is_custom and created_by = auth.uid());

create policy "food_items_delete_own_custom" on public.food_items
  for delete using (is_custom and created_by = auth.uid());

create index food_items_name_trgm_idx on public.food_items using gin (name extensions.gin_trgm_ops);

create trigger food_items_set_updated_at
  before update on public.food_items
  for each row execute function public.set_updated_at();

create table public.meal_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  logged_at timestamptz not null default now(),
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.meal_logs enable row level security;

create policy "meal_logs_owner_all" on public.meal_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index meal_logs_user_logged_idx on public.meal_logs (user_id, logged_at desc);

create trigger meal_logs_set_updated_at
  before update on public.meal_logs
  for each row execute function public.set_updated_at();

create table public.meal_log_items (
  id uuid primary key default gen_random_uuid(),
  meal_log_id uuid not null references public.meal_logs (id) on delete cascade,
  food_item_id uuid not null references public.food_items (id),
  quantity numeric(6, 2) not null default 1,
  created_at timestamptz not null default now()
);

alter table public.meal_log_items enable row level security;

create policy "meal_log_items_owner_all" on public.meal_log_items
  for all using (
    exists (
      select 1 from public.meal_logs m
      where m.id = meal_log_items.meal_log_id and m.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.meal_logs m
      where m.id = meal_log_items.meal_log_id and m.user_id = auth.uid()
    )
  );

create index meal_log_items_meal_idx on public.meal_log_items (meal_log_id);

create table public.nutrition_targets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  calories_target integer not null,
  protein_target_g integer not null,
  carbs_target_g integer not null,
  fat_target_g integer not null,
  effective_date date not null default current_date,
  source text not null check (source in ('manual', 'ai_calculated')) default 'ai_calculated',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, effective_date)
);

alter table public.nutrition_targets enable row level security;

create policy "nutrition_targets_owner_all" on public.nutrition_targets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create trigger nutrition_targets_set_updated_at
  before update on public.nutrition_targets
  for each row execute function public.set_updated_at();
