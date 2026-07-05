-- AI Memory System
-- Three tiers: episodic (conversations/messages), semantic (durable facts in
-- ai_memory), and compressed (memory_summaries) so prompt context stays
-- bounded as conversation history grows.

create table public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  channel text not null check (channel in ('text', 'voice')) default 'text',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.chat_conversations enable row level security;

create policy "chat_conversations_owner_all" on public.chat_conversations
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index chat_conversations_user_started_idx on public.chat_conversations (user_id, started_at desc);

create trigger chat_conversations_set_updated_at
  before update on public.chat_conversations
  for each row execute function public.set_updated_at();

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chat_conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  audio_url text,
  created_at timestamptz not null default now()
);

alter table public.chat_messages enable row level security;

create policy "chat_messages_owner_all" on public.chat_messages
  for all using (
    exists (
      select 1 from public.chat_conversations c
      where c.id = chat_messages.conversation_id and c.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.chat_conversations c
      where c.id = chat_messages.conversation_id and c.user_id = auth.uid()
    )
  );

create index chat_messages_conversation_idx on public.chat_messages (conversation_id, created_at);

create table public.voice_sessions (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chat_conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  stt_provider text not null default 'openai_whisper',
  tts_provider text not null default 'elevenlabs',
  tts_voice_id text,
  duration_seconds numeric(7, 2),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.voice_sessions enable row level security;

create policy "voice_sessions_owner_all" on public.voice_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index voice_sessions_user_started_idx on public.voice_sessions (user_id, started_at desc);

-- Durable, structured facts extracted from conversations. This is what lets
-- Jack reference "last time you mentioned your knee" instead of starting
-- from zero every session.
create table public.ai_memory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  memory_type text not null check (
    memory_type in (
      'injury', 'preference', 'favorite_exercise', 'disliked_exercise',
      'motivation', 'achievement', 'recurring_question', 'general'
    )
  ),
  content text not null,
  embedding extensions.vector(1536),
  confidence numeric(3, 2) not null default 0.8 check (confidence between 0 and 1),
  status text not null check (status in ('active', 'superseded')) default 'active',
  superseded_by uuid references public.ai_memory (id) on delete set null,
  source_conversation_id uuid references public.chat_conversations (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.ai_memory enable row level security;

create policy "ai_memory_owner_all" on public.ai_memory
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index ai_memory_user_type_idx on public.ai_memory (user_id, memory_type) where (status = 'active');

create index ai_memory_embedding_idx on public.ai_memory
  using hnsw (embedding extensions.vector_cosine_ops);

create trigger ai_memory_set_updated_at
  before update on public.ai_memory
  for each row execute function public.set_updated_at();

-- Rolling compressed summaries of older conversation history, so long-term
-- users don't blow the LLM context window or the per-request token budget.
create table public.memory_summaries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  period_start date not null,
  period_end date not null,
  summary text not null,
  created_at timestamptz not null default now()
);

alter table public.memory_summaries enable row level security;

create policy "memory_summaries_owner_all" on public.memory_summaries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index memory_summaries_user_period_idx on public.memory_summaries (user_id, period_end desc);
