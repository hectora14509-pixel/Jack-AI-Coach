-- Viral Growth System
-- Schema lives here from day one; UI activation is a later roadmap phase.
-- Referral attribution and achievement unlocking are written by service-role
-- Edge Functions, not directly by the client.

create table public.referral_codes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles (id) on delete cascade,
  code text not null unique,
  created_at timestamptz not null default now()
);

alter table public.referral_codes enable row level security;

create policy "referral_codes_owner_select" on public.referral_codes
  for select using (auth.uid() = owner_id);

create policy "referral_codes_owner_insert" on public.referral_codes
  for insert with check (auth.uid() = owner_id);

create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  referral_code_id uuid not null references public.referral_codes (id) on delete cascade,
  referrer_id uuid not null references public.profiles (id) on delete cascade,
  referred_id uuid not null unique references public.profiles (id) on delete cascade,
  status text not null check (status in ('pending', 'completed', 'rewarded')) default 'pending',
  completed_at timestamptz,
  reward_granted_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.referrals enable row level security;

create policy "referrals_participant_select" on public.referrals
  for select using (auth.uid() = referrer_id or auth.uid() = referred_id);

create index referrals_referrer_idx on public.referrals (referrer_id);

-- Catalog of unlockable achievements. Global, read-only from the client.
create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null,
  icon text,
  category text not null check (category in ('workout', 'nutrition', 'streak', 'social', 'milestone')),
  criteria jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.achievements enable row level security;

create policy "achievements_readable_by_authenticated" on public.achievements
  for select using (auth.role() = 'authenticated');

create table public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  achievement_id uuid not null references public.achievements (id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  unique (user_id, achievement_id)
);

alter table public.user_achievements enable row level security;

create policy "user_achievements_owner_select" on public.user_achievements
  for select using (auth.uid() = user_id);

create index user_achievements_user_idx on public.user_achievements (user_id, unlocked_at desc);

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references public.profiles (id) on delete set null,
  name text not null,
  description text,
  challenge_type text not null check (
    challenge_type in ('workout_count', 'streak', 'weight_loss', 'custom')
  ),
  start_date date not null,
  end_date date not null,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.challenges enable row level security;

create policy "challenges_select" on public.challenges
  for select using (is_public or auth.uid() = created_by);

create policy "challenges_owner_modify" on public.challenges
  for all using (auth.uid() = created_by) with check (auth.uid() = created_by);

create trigger challenges_set_updated_at
  before update on public.challenges
  for each row execute function public.set_updated_at();

create table public.challenge_participants (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  invited_by uuid references public.profiles (id) on delete set null,
  status text not null check (status in ('invited', 'active', 'completed')) default 'active',
  progress jsonb not null default '{}'::jsonb,
  joined_at timestamptz not null default now(),
  unique (challenge_id, user_id)
);

alter table public.challenge_participants enable row level security;

create policy "challenge_participants_select" on public.challenge_participants
  for select using (
    auth.uid() = user_id
    or exists (
      select 1 from public.challenges c
      where c.id = challenge_participants.challenge_id and c.created_by = auth.uid()
    )
  );

create policy "challenge_participants_self_insert" on public.challenge_participants
  for insert with check (auth.uid() = user_id);

create policy "challenge_participants_self_update" on public.challenge_participants
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index challenge_participants_challenge_idx on public.challenge_participants (challenge_id);

-- Growth-loop analytics: what gets shared and where.
create table public.share_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  share_type text not null check (
    share_type in ('workout_complete', 'streak', 'weight_milestone', 'achievement', 'challenge_invite')
  ),
  reference_id uuid,
  platform text,
  shared_at timestamptz not null default now()
);

alter table public.share_events enable row level security;

create policy "share_events_owner_all" on public.share_events
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index share_events_user_idx on public.share_events (user_id, shared_at desc);
