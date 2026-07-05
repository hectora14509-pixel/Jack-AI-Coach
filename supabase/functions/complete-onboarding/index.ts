import { z } from 'npm:zod@^4';

import { corsHeaders } from '../_shared/cors.ts';
import { createAdminClient, createUserClient } from '../_shared/supabaseClients.ts';

const payloadSchema = z.object({
  profile: z.object({
    fullName: z.string().trim().min(1),
    dateOfBirth: z.string(),
    sex: z.enum(['male', 'female', 'other', 'prefer_not_to_say']),
    heightCm: z.number().positive(),
    experienceLevel: z.enum(['beginner', 'intermediate', 'advanced']),
  }),
  goal: z.object({
    goalType: z.enum(['lose_weight', 'gain_muscle', 'maintain', 'improve_endurance', 'general_health']),
    targetWeightKg: z.number().positive().optional(),
    activityLevel: z.enum(['sedentary', 'light', 'moderate', 'active', 'very_active']),
    workoutsPerWeek: z.number().int().min(1).max(7),
  }),
  preferences: z.object({
    units: z.enum(['metric', 'imperial']),
    equipmentAccess: z.array(z.string()).min(1),
    preferredWorkoutTime: z.enum(['morning', 'afternoon', 'evening', 'flexible']),
    coachTone: z.enum(['encouraging', 'direct', 'playful']),
  }),
  notes: z.object({
    injuries: z.string().trim().max(500).optional(),
    general: z.string().trim().max(500).optional(),
  }),
  referralCode: z.string().trim().optional(),
});

async function embedText(text: string): Promise<number[] | null> {
  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) return null;

  try {
    const response = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ model: 'text-embedding-3-small', input: text }),
    });
    if (!response.ok) {
      console.error('OpenAI embeddings request failed', await response.text());
      return null;
    }
    const json = await response.json();
    return json.data?.[0]?.embedding ?? null;
  } catch (error) {
    console.error('OpenAI embeddings request threw', error);
    return null;
  }
}

function generateReferralCode(): string {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase();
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

    const { error: profileError } = await admin
      .from('profiles')
      .update({
        full_name: body.profile.fullName,
        date_of_birth: body.profile.dateOfBirth,
        sex: body.profile.sex,
        height_cm: body.profile.heightCm,
        experience_level: body.profile.experienceLevel,
        onboarding_completed: true,
      })
      .eq('id', user.id);

    if (profileError) throw profileError;

    const { error: goalError } = await admin.from('user_goals').insert({
      user_id: user.id,
      goal_type: body.goal.goalType,
      target_weight_kg: body.goal.targetWeightKg,
      activity_level: body.goal.activityLevel,
      workouts_per_week: body.goal.workoutsPerWeek,
    });

    if (goalError) throw goalError;

    const { error: preferencesError } = await admin
      .from('user_preferences')
      .update({
        units: body.preferences.units,
        equipment_access: body.preferences.equipmentAccess,
        preferred_workout_time: body.preferences.preferredWorkoutTime,
        coach_tone: body.preferences.coachTone,
      })
      .eq('user_id', user.id);

    if (preferencesError) throw preferencesError;

    // Best-effort: seed AI Memory from onboarding notes. Never block onboarding on this.
    const noteEntries: Array<{ type: 'injury' | 'general'; content: string }> = [];
    if (body.notes.injuries) noteEntries.push({ type: 'injury', content: body.notes.injuries });
    if (body.notes.general) noteEntries.push({ type: 'general', content: body.notes.general });

    for (const note of noteEntries) {
      try {
        const embedding = await embedText(note.content);
        await admin.from('ai_memory').insert({
          user_id: user.id,
          memory_type: note.type,
          content: note.content,
          embedding,
          confidence: 1,
        });
      } catch (error) {
        console.error('Failed to seed ai_memory from onboarding note', error);
      }
    }

    // Best-effort: generate the new user's own referral code.
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        const { error: codeError } = await admin
          .from('referral_codes')
          .insert({ owner_id: user.id, code: generateReferralCode() });
        if (!codeError) break;
        if (attempt === 2) console.error('Failed to generate referral code after retries', codeError);
      }
    } catch (error) {
      console.error('Referral code generation threw', error);
    }

    // Best-effort: attribute this signup to whoever referred them.
    if (body.referralCode) {
      try {
        const { data: referralCodeRow } = await admin
          .from('referral_codes')
          .select('id, owner_id')
          .eq('code', body.referralCode.toUpperCase())
          .maybeSingle();

        if (referralCodeRow && referralCodeRow.owner_id !== user.id) {
          await admin.from('referrals').insert({
            referral_code_id: referralCodeRow.id,
            referrer_id: referralCodeRow.owner_id,
            referred_id: user.id,
          });
        }
      } catch (error) {
        console.error('Referral attribution failed', error);
      }
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('complete-onboarding failed', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
