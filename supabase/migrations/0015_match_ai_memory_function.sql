-- pgvector cosine-distance similarity search isn't expressible through
-- PostgREST's normal filter syntax, so retrieval for the coach-chat Edge
-- Function goes through this RPC instead. Called with the service-role
-- client, so user scoping is done via the explicit p_user_id parameter
-- rather than relying on RLS.

create or replace function public.match_ai_memory(
  p_user_id uuid,
  p_query_embedding extensions.vector(1536),
  p_match_count int default 5
)
returns table (
  id uuid,
  memory_type text,
  content text,
  confidence numeric,
  similarity float
)
language sql
stable
set search_path = public, extensions
as $$
  select
    id,
    memory_type,
    content,
    confidence,
    1 - (embedding <=> p_query_embedding) as similarity
  from public.ai_memory
  where user_id = p_user_id
    and status = 'active'
    and embedding is not null
  order by embedding <=> p_query_embedding
  limit p_match_count;
$$;
