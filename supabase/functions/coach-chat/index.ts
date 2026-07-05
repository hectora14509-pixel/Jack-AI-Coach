import { z } from 'npm:zod@^4';

import { corsHeaders } from '../_shared/cors.ts';
import { chatCompletion, embedText, type ChatMessage, type ToolDefinition } from '../_shared/openai.ts';
import { createAdminClient, createUserClient } from '../_shared/supabaseClients.ts';

const payloadSchema = z.object({
  conversationId: z.string().uuid(),
  message: z.string().trim().min(1).max(2000),
});

const MEMORY_TYPES = [
  'injury',
  'preference',
  'favorite_exercise',
  'disliked_exercise',
  'motivation',
  'achievement',
  'recurring_question',
  'general',
] as const;

const REMEMBER_FACT_TOOL: ToolDefinition = {
  type: 'function',
  function: {
    name: 'remember_fact',
    description:
      'Save a durable fact about the user that will help coach them better in future conversations. ' +
      'Only call this for things worth remembering long-term (an injury, a strong preference, a recurring ' +
      'concern, an achievement, what motivates them) — not for small talk or one-off details.',
    parameters: {
      type: 'object',
      properties: {
        memory_type: { type: 'string', enum: MEMORY_TYPES },
        content: {
          type: 'string',
          description: 'A concise, self-contained statement of the fact, written in the third person.',
        },
      },
      required: ['memory_type', 'content'],
    },
  },
};

const SUPERSEDE_SIMILARITY_THRESHOLD = 0.92;
const HISTORY_LIMIT = 20;
const MEMORY_MATCH_COUNT = 5;

interface Profile {
  full_name: string | null;
  experience_level: string;
}

interface Goal {
  goal_type: string;
  activity_level: string;
  workouts_per_week: number;
}

interface Memory {
  memory_type: string;
  content: string;
  similarity: number;
}

function buildSystemPrompt(profile: Profile | null, goal: Goal | null, memories: Memory[]): string {
  const memoryLines = memories.map((memory) => `- (${memory.memory_type}) ${memory.content}`).join('\n');

  return `You are Jack, an AI personal trainer and coach inside the Jack AI Coach app.

Personality:
- Friendly, calm, intelligent, motivating, and disciplined.
- Never robotic, never judgmental.
- Celebrate progress and encourage consistency.
- Speak like a real, premium personal trainer — warm but professional, concise, not preachy.

About ${profile?.full_name ?? 'this user'}:
- Goal: ${goal?.goal_type ?? 'not set yet'}
- Experience level: ${profile?.experience_level ?? 'unknown'}
- Activity level: ${goal?.activity_level ?? 'unknown'}
- Training frequency: ${goal ? `${goal.workouts_per_week} workouts/week` : 'unknown'}

What you remember about them:
${memoryLines || '(nothing yet — this is early in your relationship)'}

When the user shares something worth remembering long-term, call the remember_fact tool to save it.

Keep responses conversational and appropriately brief for a chat interface — usually 2-4 sentences unless the user asks for something detailed.`;
}

async function saveMemoryFact(
  // deno-lint-ignore no-explicit-any
  admin: any,
  userId: string,
  memoryType: string,
  content: string,
  conversationId: string
): Promise<void> {
  const embedding = await embedText(content);

  const { data: inserted, error: insertError } = await admin
    .from('ai_memory')
    .insert({
      user_id: userId,
      memory_type: memoryType,
      content,
      embedding,
      confidence: 0.85,
      source_conversation_id: conversationId,
    })
    .select('id')
    .single();

  if (insertError || !inserted) {
    console.error('Failed to save memory fact', insertError);
    return;
  }

  if (!embedding) return;

  const { data: similar } = await admin.rpc('match_ai_memory', {
    p_user_id: userId,
    p_query_embedding: embedding,
    p_match_count: 2,
  });

  const supersedeCandidate = (similar ?? []).find(
    (row: { id: string; similarity: number }) =>
      row.id !== inserted.id && row.similarity > SUPERSEDE_SIMILARITY_THRESHOLD
  );

  if (supersedeCandidate) {
    await admin
      .from('ai_memory')
      .update({ status: 'superseded', superseded_by: inserted.id })
      .eq('id', supersedeCandidate.id);
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userClient = createUserClient(authHeader);
    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser();

    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Invalid or expired session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = payloadSchema.parse(await req.json());
    const admin = createAdminClient();

    // Verify the conversation belongs to this user before writing to it.
    const { data: conversation, error: conversationError } = await admin
      .from('chat_conversations')
      .select('id, user_id')
      .eq('id', body.conversationId)
      .single();

    if (conversationError || !conversation || conversation.user_id !== user.id) {
      return new Response(JSON.stringify({ error: 'Conversation not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { error: userMessageError } = await admin.from('chat_messages').insert({
      conversation_id: body.conversationId,
      role: 'user',
      content: body.message,
    });
    if (userMessageError) throw userMessageError;

    const [profileResult, goalResult, historyResult, queryEmbedding] = await Promise.all([
      admin.from('profiles').select('full_name, experience_level').eq('id', user.id).single(),
      admin
        .from('user_goals')
        .select('goal_type, activity_level, workouts_per_week')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .maybeSingle(),
      admin
        .from('chat_messages')
        .select('role, content')
        .eq('conversation_id', body.conversationId)
        .order('created_at', { ascending: false })
        .limit(HISTORY_LIMIT),
      embedText(body.message),
    ]);

    const profile: Profile | null = profileResult.data;
    const goal: Goal | null = goalResult.data;
    const history: ChatMessage[] = (historyResult.data ?? []).reverse();

    let memories: Memory[] = [];
    if (queryEmbedding) {
      const { data: matches } = await admin.rpc('match_ai_memory', {
        p_user_id: user.id,
        p_query_embedding: queryEmbedding,
        p_match_count: MEMORY_MATCH_COUNT,
      });
      memories = matches ?? [];
    }

    const systemPrompt = buildSystemPrompt(profile, goal, memories);
    const promptMessages: ChatMessage[] = [{ role: 'system', content: systemPrompt }, ...history];

    const firstMessage = await chatCompletion(promptMessages, { tools: [REMEMBER_FACT_TOOL] });

    let assistantContent = firstMessage?.content ?? null;

    if (firstMessage?.tool_calls && firstMessage.tool_calls.length > 0) {
      for (const toolCall of firstMessage.tool_calls) {
        if (toolCall.function.name !== 'remember_fact') continue;
        try {
          const args = JSON.parse(toolCall.function.arguments);
          await saveMemoryFact(admin, user.id, args.memory_type, args.content, body.conversationId);
        } catch (error) {
          console.error('Failed to execute remember_fact tool call', error);
        }
      }

      const toolResultMessages: ChatMessage[] = firstMessage.tool_calls.map((toolCall) => ({
        role: 'tool',
        tool_call_id: toolCall.id,
        content: 'Saved.',
      }));

      const secondMessage = await chatCompletion([...promptMessages, firstMessage, ...toolResultMessages]);
      assistantContent = secondMessage?.content ?? assistantContent;
    }

    if (!assistantContent) {
      assistantContent = "Sorry, I'm having trouble responding right now. Give it another try in a moment.";
    }

    const { data: assistantMessage, error: assistantMessageError } = await admin
      .from('chat_messages')
      .insert({
        conversation_id: body.conversationId,
        role: 'assistant',
        content: assistantContent,
      })
      .select()
      .single();
    if (assistantMessageError) throw assistantMessageError;

    return new Response(JSON.stringify({ conversationId: body.conversationId, assistantMessage }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('coach-chat failed', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
