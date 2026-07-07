/**
 * Jack's "brain": context assembly (profile, goal, recent history, vector-
 * retrieved memories), the GPT-4o call with tool-based memory extraction,
 * and persisting the exchange. Shared by coach-chat (text) and voice-chat
 * (voice) so the two channels never drift apart or duplicate this logic.
 */

import { chatCompletion, embedText, type ChatMessage, type ToolDefinition } from './openai.ts';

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
const EMBEDDING_BACKFILL_LIMIT = 10;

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

interface CoachingSignal {
  adherence_pct: number | null;
  performance_trend: string | null;
  weight_trend_delta_kg: number | null;
  calorie_adherence_pct: number | null;
  churn_risk: string;
}

interface AdaptationEvent {
  description: string;
}

export interface ChatMessageRow {
  id: string;
  conversation_id: string;
  role: string;
  content: string;
  audio_url: string | null;
  created_at: string;
}

function buildSystemPrompt(
  profile: Profile | null,
  goal: Goal | null,
  memories: Memory[],
  signals: CoachingSignal | null,
  recentAdaptations: AdaptationEvent[]
): string {
  const memoryLines = memories.map((memory) => `- (${memory.memory_type}) ${memory.content}`).join('\n');

  const signalsSection = signals
    ? `Current coaching signals (from the Adaptive Personalization Engine, computed nightly):
- Adherence this week: ${signals.adherence_pct ?? 'unknown'}%
- Performance trend: ${signals.performance_trend ?? 'not enough data yet'}
- Weight trend: ${
        signals.weight_trend_delta_kg != null
          ? `${signals.weight_trend_delta_kg > 0 ? '+' : ''}${signals.weight_trend_delta_kg}kg over the last ~month`
          : 'not enough data yet'
      }
- Nutrition adherence: ${signals.calorie_adherence_pct ?? 'unknown'}%
- Engagement risk: ${signals.churn_risk}`
    : "No coaching signals computed yet — this is a new or lightly-active user, so avoid referencing trends you don't have.";

  const adaptationsSection =
    recentAdaptations.length > 0
      ? recentAdaptations.map((event) => `- ${event.description}`).join('\n')
      : '(none recently)';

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

${signalsSection}

Automatic plan adjustments made recently:
${adaptationsSection}

Use the signals and recent adjustments naturally when relevant (e.g. acknowledging a good week, checking
in if engagement risk is high, explaining why their plan changed if they ask) — never recite numbers
robotically, and never mention a signal or adjustment that isn't listed above.

When the user shares something worth remembering long-term, call the remember_fact tool to save it.

Keep responses conversational and appropriately brief — usually 2-4 sentences unless the user asks for
something detailed. If this is a voice conversation, keep it especially natural to say out loud: short
sentences, no bullet points or markdown.`;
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

/**
 * Onboarding intentionally seeds ai_memory rows without embeddings (the
 * questionnaire stays 100% AI-free — see complete-onboarding). This backfills
 * them the first time the user actually talks to Jack, so the OpenAI cost is
 * paid only when AI assistance is actually requested, never at registration.
 */
async function backfillMemoryEmbeddings(
  // deno-lint-ignore no-explicit-any
  admin: any,
  userId: string
): Promise<void> {
  const { data: unembedded } = await admin
    .from('ai_memory')
    .select('id, content')
    .eq('user_id', userId)
    .eq('status', 'active')
    .is('embedding', null)
    .limit(EMBEDDING_BACKFILL_LIMIT);

  for (const memory of unembedded ?? []) {
    const embedding = await embedText(memory.content);
    if (!embedding) continue;
    await admin.from('ai_memory').update({ embedding }).eq('id', memory.id);
  }
}

/**
 * Inserts the user's message, assembles context, gets Jack's reply (running
 * any remember_fact tool calls along the way), persists the assistant
 * message, and returns it.
 */
export async function generateJackReply(
  // deno-lint-ignore no-explicit-any
  admin: any,
  userId: string,
  conversationId: string,
  userMessage: string
): Promise<ChatMessageRow> {
  const { error: userMessageError } = await admin.from('chat_messages').insert({
    conversation_id: conversationId,
    role: 'user',
    content: userMessage,
  });
  if (userMessageError) throw userMessageError;

  const [profileResult, goalResult, historyResult, signalResult, adaptationsResult, queryEmbedding] =
    await Promise.all([
      admin.from('profiles').select('full_name, experience_level').eq('id', userId).single(),
      admin
        .from('user_goals')
        .select('goal_type, activity_level, workouts_per_week')
        .eq('user_id', userId)
        .eq('is_active', true)
        .maybeSingle(),
      admin
        .from('chat_messages')
        .select('role, content')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false })
        .limit(HISTORY_LIMIT),
      admin
        .from('coaching_signals')
        .select('adherence_pct, performance_trend, weight_trend_delta_kg, calorie_adherence_pct, churn_risk')
        .eq('user_id', userId)
        .order('computed_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      admin
        .from('adaptation_events')
        .select('description')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(3),
      embedText(userMessage),
    ]);

  const profile: Profile | null = profileResult.data;
  const goal: Goal | null = goalResult.data;
  const history: ChatMessage[] = (historyResult.data ?? []).reverse();
  const signals: CoachingSignal | null = signalResult.data;
  const recentAdaptations: AdaptationEvent[] = adaptationsResult.data ?? [];

  await backfillMemoryEmbeddings(admin, userId);

  let memories: Memory[] = [];
  if (queryEmbedding) {
    const { data: matches } = await admin.rpc('match_ai_memory', {
      p_user_id: userId,
      p_query_embedding: queryEmbedding,
      p_match_count: MEMORY_MATCH_COUNT,
    });
    memories = matches ?? [];
  }

  const systemPrompt = buildSystemPrompt(profile, goal, memories, signals, recentAdaptations);
  const promptMessages: ChatMessage[] = [{ role: 'system', content: systemPrompt }, ...history];

  const firstMessage = await chatCompletion(promptMessages, { tools: [REMEMBER_FACT_TOOL] });

  let assistantContent = firstMessage?.content ?? null;

  if (firstMessage?.tool_calls && firstMessage.tool_calls.length > 0) {
    for (const toolCall of firstMessage.tool_calls) {
      if (toolCall.function.name !== 'remember_fact') continue;
      try {
        const args = JSON.parse(toolCall.function.arguments);
        await saveMemoryFact(admin, userId, args.memory_type, args.content, conversationId);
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
      conversation_id: conversationId,
      role: 'assistant',
      content: assistantContent,
    })
    .select()
    .single();
  if (assistantMessageError) throw assistantMessageError;

  return assistantMessage;
}
