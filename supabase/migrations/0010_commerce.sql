-- Commerce: mirrors RevenueCat entitlement state so the rest of the app can
-- gate features with a plain Postgres read instead of calling RevenueCat
-- directly. Written only by the revenuecat-webhook Edge Function (service
-- role), never by the client.

create table public.subscriptions (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  revenuecat_app_user_id text unique,
  product_id text,
  entitlement_id text,
  status text not null check (
    status in ('active', 'trialing', 'expired', 'cancelled', 'billing_issue')
  ) default 'expired',
  store text check (store in ('app_store', 'play_store')),
  current_period_start timestamptz,
  current_period_end timestamptz,
  will_renew boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.subscriptions enable row level security;

create policy "subscriptions_owner_select" on public.subscriptions
  for select using (auth.uid() = user_id);

create trigger subscriptions_set_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- Append-only raw webhook log for audit/debugging. No client access at all;
-- only the service role (used by the webhook function) can read or write it.
create table public.entitlement_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  revenuecat_event_id text unique,
  event_type text not null,
  raw_payload jsonb not null,
  received_at timestamptz not null default now()
);

alter table public.entitlement_events enable row level security;
