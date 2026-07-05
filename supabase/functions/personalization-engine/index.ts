/**
 * The Adaptive Personalization Engine. Triggered nightly by pg_cron (see
 * 0016_personalization_engine_cron.sql) — never client-facing, since
 * coaching_signals/adaptation_events are owner-SELECT only by design.
 *
 * For each onboarded user: computes a coaching_signals snapshot from their
 * workout, nutrition, weight, habit, and check-in history, then applies a
 * bounded set of adaptations (deload, volume increase, nutrition retarget,
 * tone shift) and logs each as an adaptation_event so Jack can explain why
 * the plan changed.
 *
 * Known v1 limitation: this loops over users sequentially in a single
 * invocation. Fine at early-stage scale; a large user base would need a
 * queue-based fan-out instead of growing this loop.
 */

import { corsHeaders } from '../_shared/cors.ts';
import { calculateNutritionTargets } from '../_shared/nutritionCalculator.ts';
import { createAdminClient } from '../_shared/supabaseClients.ts';

const RECENT_WINDOW_DAYS = 7;
const TREND_WINDOW_DAYS = 28;
const DELOAD_COOLDOWN_DAYS = 14;
const VOLUME_INCREASE_COOLDOWN_DAYS = 14;
const NUTRITION_ADJUSTMENT_COOLDOWN_DAYS = 14;
const MAX_TARGET_SETS = 6;

function toDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function daysAgo(n: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - n);
  return date;
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function daysSince(dateString: string): number {
  return (Date.now() - new Date(dateString).getTime()) / (1000 * 60 * 60 * 24);
}

interface Goal {
  goal_type: 'lose_weight' | 'gain_muscle' | 'maintain' | 'improve_endurance' | 'general_health';
  activity_level: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
  workouts_per_week: number;
}

interface Profile {
  sex: 'male' | 'female' | 'other' | 'prefer_not_to_say' | null;
  date_of_birth: string | null;
  height_cm: number | null;
}

interface Preferences {
  coach_tone: 'encouraging' | 'direct' | 'playful';
}

interface Signals {
  goal: Goal | null;
  profile: Profile | null;
  preferences: Preferences | null;
  adherence_pct: number | null;
  skipped_workouts_streak: number;
  weight_trend_delta_kg: number | null;
  calorie_adherence_pct: number | null;
  performance_trend: 'improving' | 'plateau' | 'regressing' | null;
  churn_risk: 'low' | 'medium' | 'high';
  deload_recommended: boolean;
}

// deno-lint-ignore no-explicit-any
async function computeCalorieAdherence(admin: any, userId: string): Promise<number | null> {
  const windowStart = daysAgo(RECENT_WINDOW_DAYS - 1);
  windowStart.setUTCHours(0, 0, 0, 0);

  const [targetsResult, mealLogsResult] = await Promise.all([
    admin
      .from('nutrition_targets')
      .select('calories_target, effective_date')
      .eq('user_id', userId)
      .lte('effective_date', toDateString(new Date()))
      .order('effective_date', { ascending: false })
      .limit(30),
    admin
      .from('meal_logs')
      .select('logged_at, meal_log_items (quantity, food_items (calories))')
      .eq('user_id', userId)
      .gte('logged_at', windowStart.toISOString()),
  ]);

  const targets: { calories_target: number; effective_date: string }[] = targetsResult.data ?? [];
  const mealLogs = mealLogsResult.data ?? [];

  const caloriesByDay = new Map<string, number>();
  for (const meal of mealLogs) {
    const dayStr = String(meal.logged_at).slice(0, 10);
    let mealCalories = 0;
    for (const item of meal.meal_log_items ?? []) {
      mealCalories += (item.food_items?.calories ?? 0) * item.quantity;
    }
    caloriesByDay.set(dayStr, (caloriesByDay.get(dayStr) ?? 0) + mealCalories);
  }

  const findTargetFor = (dayStr: string) =>
    targets.find((target) => target.effective_date <= dayStr)?.calories_target ?? null;

  const scores: number[] = [];
  for (let i = 0; i < RECENT_WINDOW_DAYS; i += 1) {
    const dayStr = toDateString(daysAgo(i));
    const target = findTargetFor(dayStr);
    if (target == null) continue;
    const actual = caloriesByDay.get(dayStr) ?? 0;
    const score = actual === 0 ? 0 : Math.max(0, 100 - (Math.abs(actual - target) / target) * 100);
    scores.push(score);
  }

  const result = average(scores);
  return result === null ? null : Math.round(result);
}

async function computePerformanceTrend(
  // deno-lint-ignore no-explicit-any
  admin: any,
  userId: string
): Promise<'improving' | 'plateau' | 'regressing' | null> {
  const { data: completedLogs } = await admin
    .from('workout_logs')
    .select('id, started_at')
    .eq('user_id', userId)
    .eq('status', 'completed')
    .order('started_at', { ascending: false })
    .limit(6);

  if (!completedLogs || completedLogs.length < 4) return null;

  const logIds = completedLogs.map((log: { id: string }) => log.id);
  const { data: sets } = await admin
    .from('workout_log_sets')
    .select('workout_log_id, reps_completed, weight_kg')
    .in('workout_log_id', logIds);

  const volumeByLog = new Map<string, number>();
  for (const set of sets ?? []) {
    const volume = (set.reps_completed ?? 0) * (set.weight_kg ?? 1);
    volumeByLog.set(set.workout_log_id, (volumeByLog.get(set.workout_log_id) ?? 0) + volume);
  }

  const orderedVolumes = completedLogs.map((log: { id: string }) => volumeByLog.get(log.id) ?? 0);
  const recentAvg = average(orderedVolumes.slice(0, 2));
  const priorAvg = average(orderedVolumes.slice(2, Math.min(5, orderedVolumes.length)));

  if (recentAvg == null || priorAvg == null || priorAvg === 0) return null;
  if (recentAvg > priorAvg * 1.05) return 'improving';
  if (recentAvg < priorAvg * 0.9) return 'regressing';
  return 'plateau';
}

// deno-lint-ignore no-explicit-any
async function getLastActivityDate(admin: any, userId: string): Promise<Date | null> {
  const { data: userHabits } = await admin.from('habits').select('id').eq('user_id', userId);
  const habitIds = (userHabits ?? []).map((habit: { id: string }) => habit.id);

  const [workoutResult, mealResult, checkInResult, habitLogResult] = await Promise.all([
    admin
      .from('workout_logs')
      .select('started_at')
      .eq('user_id', userId)
      .order('started_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    admin
      .from('meal_logs')
      .select('logged_at')
      .eq('user_id', userId)
      .order('logged_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    admin
      .from('daily_check_ins')
      .select('check_in_date')
      .eq('user_id', userId)
      .order('check_in_date', { ascending: false })
      .limit(1)
      .maybeSingle(),
    habitIds.length > 0
      ? admin
          .from('habit_logs')
          .select('completed_at')
          .in('habit_id', habitIds)
          .order('completed_at', { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const candidates = [
    workoutResult.data?.started_at,
    mealResult.data?.logged_at,
    checkInResult.data?.check_in_date,
    habitLogResult.data?.completed_at,
  ].filter((value): value is string => Boolean(value));

  if (candidates.length === 0) return null;
  return new Date(Math.max(...candidates.map((value) => new Date(value).getTime())));
}

// deno-lint-ignore no-explicit-any
async function computeSignalsForUser(admin: any, userId: string): Promise<Signals> {
  const since7 = daysAgo(RECENT_WINDOW_DAYS).toISOString();
  const since28 = daysAgo(TREND_WINDOW_DAYS).toISOString();

  const [
    goalResult,
    profileResult,
    preferencesResult,
    recentWorkoutLogsResult,
    skipStreakLogsResult,
    weightLogsResult,
    checkInsResult,
  ] = await Promise.all([
    admin
      .from('user_goals')
      .select('goal_type, activity_level, workouts_per_week')
      .eq('user_id', userId)
      .eq('is_active', true)
      .maybeSingle(),
    admin.from('profiles').select('sex, date_of_birth, height_cm').eq('id', userId).single(),
    admin.from('user_preferences').select('coach_tone').eq('user_id', userId).single(),
    admin
      .from('workout_logs')
      .select('status, perceived_effort')
      .eq('user_id', userId)
      .gte('started_at', since7),
    admin
      .from('workout_logs')
      .select('status')
      .eq('user_id', userId)
      .order('started_at', { ascending: false })
      .limit(10),
    admin
      .from('weight_logs')
      .select('weight_kg, logged_at')
      .eq('user_id', userId)
      .gte('logged_at', since28)
      .order('logged_at', { ascending: true }),
    admin
      .from('daily_check_ins')
      .select('mood, energy, motivation')
      .eq('user_id', userId)
      .order('check_in_date', { ascending: false })
      .limit(5),
  ]);

  const goal: Goal | null = goalResult.data;
  const profile: Profile | null = profileResult.data;
  const preferences: Preferences | null = preferencesResult.data;
  const recentWorkoutLogs: { status: string; perceived_effort: number | null }[] =
    recentWorkoutLogsResult.data ?? [];
  const skipStreakLogs: { status: string }[] = skipStreakLogsResult.data ?? [];
  const weightLogs: { weight_kg: number; logged_at: string }[] = weightLogsResult.data ?? [];
  const checkIns: { energy: number | null }[] = checkInsResult.data ?? [];

  const completedCount = recentWorkoutLogs.filter((log) => log.status === 'completed').length;
  const adherence_pct = goal?.workouts_per_week
    ? Math.min(100, Math.round((completedCount / goal.workouts_per_week) * 100))
    : null;

  let skipped_workouts_streak = 0;
  for (const log of skipStreakLogs) {
    if (log.status === 'skipped') skipped_workouts_streak += 1;
    else if (log.status === 'completed') break;
  }

  let weight_trend_delta_kg: number | null = null;
  if (weightLogs.length >= 2) {
    const first = weightLogs[0]!;
    const last = weightLogs[weightLogs.length - 1]!;
    weight_trend_delta_kg = Math.round((last.weight_kg - first.weight_kg) * 10) / 10;
  }

  const calorie_adherence_pct = await computeCalorieAdherence(admin, userId);
  const performance_trend = await computePerformanceTrend(admin, userId);

  const lastActivity = await getLastActivityDate(admin, userId);
  const daysSinceActivity = lastActivity ? daysSince(lastActivity.toISOString()) : Infinity;

  let churn_risk: 'low' | 'medium' | 'high' = 'low';
  if (daysSinceActivity > 10 || (adherence_pct !== null && adherence_pct < 25)) {
    churn_risk = 'high';
  } else if (daysSinceActivity > 5 || (adherence_pct !== null && adherence_pct < 50)) {
    churn_risk = 'medium';
  }

  const avgEnergy = average(
    checkIns.map((checkIn) => checkIn.energy).filter((value): value is number => value != null)
  );
  const avgEffort = average(
    recentWorkoutLogs
      .filter((log) => log.status === 'completed')
      .map((log) => log.perceived_effort)
      .filter((value): value is number => value != null)
  );
  const deload_recommended =
    performance_trend === 'regressing' &&
    ((avgEnergy !== null && avgEnergy < 2.5) || (avgEffort !== null && avgEffort >= 8));

  return {
    goal,
    profile,
    preferences,
    adherence_pct,
    skipped_workouts_streak,
    weight_trend_delta_kg,
    calorie_adherence_pct,
    performance_trend,
    churn_risk,
    deload_recommended,
  };
}

async function applyAdaptations(
  // deno-lint-ignore no-explicit-any
  admin: any,
  userId: string,
  coachingSignalId: string,
  signals: Signals
): Promise<void> {
  const { data: injuryMemories } = await admin
    .from('ai_memory')
    .select('content')
    .eq('user_id', userId)
    .eq('memory_type', 'injury')
    .eq('status', 'active')
    .limit(3);

  const hasInjuryFlag = (injuryMemories ?? []).length > 0;
  const injuryNote: string | undefined = injuryMemories?.[0]?.content;

  const { data: activeProgram } = await admin
    .from('workout_programs')
    .select('id')
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle();

  if (activeProgram) {
    const { data: days } = await admin.from('workout_days').select('id').eq('program_id', activeProgram.id);
    const dayIds = (days ?? []).map((day: { id: string }) => day.id);

    if (dayIds.length > 0) {
      if (signals.deload_recommended) {
        const { data: recentDeload } = await admin
          .from('adaptation_events')
          .select('created_at')
          .eq('user_id', userId)
          .eq('event_type', 'deload_triggered')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        const cooledDown = !recentDeload || daysSince(recentDeload.created_at) > DELOAD_COOLDOWN_DAYS;

        if (cooledDown) {
          const { data: dayExercises } = await admin
            .from('workout_day_exercises')
            .select('id, target_sets')
            .in('workout_day_id', dayIds);

          for (const exercise of dayExercises ?? []) {
            const newSets = Math.max(1, Math.round(exercise.target_sets * 0.8));
            await admin.from('workout_day_exercises').update({ target_sets: newSets }).eq('id', exercise.id);
          }

          let description =
            'Reduced your training volume by about 20% this week — recent effort levels and check-ins point to needing a lighter week to recover.';
          if (hasInjuryFlag && injuryNote) {
            description += ` I also noted: "${injuryNote}" — worth easing off until that clears up.`;
          }

          await admin.from('adaptation_events').insert({
            user_id: userId,
            coaching_signal_id: coachingSignalId,
            event_type: 'deload_triggered',
            description,
            payload: { multiplier: 0.8 },
          });
        }
      } else if (signals.performance_trend === 'improving' && !hasInjuryFlag) {
        const { data: recentIncrease } = await admin
          .from('adaptation_events')
          .select('created_at')
          .eq('user_id', userId)
          .eq('event_type', 'workout_volume_adjusted')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        const cooledDown =
          !recentIncrease || daysSince(recentIncrease.created_at) > VOLUME_INCREASE_COOLDOWN_DAYS;

        if (cooledDown) {
          const { data: dayExercises } = await admin
            .from('workout_day_exercises')
            .select('id, target_sets')
            .in('workout_day_id', dayIds);

          for (const exercise of dayExercises ?? []) {
            const newSets = Math.min(MAX_TARGET_SETS, exercise.target_sets + 1);
            if (newSets !== exercise.target_sets) {
              await admin
                .from('workout_day_exercises')
                .update({ target_sets: newSets })
                .eq('id', exercise.id);
            }
          }

          await admin.from('adaptation_events').insert({
            user_id: userId,
            coaching_signal_id: coachingSignalId,
            event_type: 'workout_volume_adjusted',
            description:
              "You've been trending upward — added an extra set across your program to keep you progressing.",
            payload: { delta_sets: 1 },
          });
        }
      }
    }
  }

  if (
    signals.goal &&
    signals.profile?.date_of_birth &&
    signals.profile?.height_cm &&
    signals.profile?.sex &&
    signals.weight_trend_delta_kg !== null
  ) {
    const { data: latestWeight } = await admin
      .from('weight_logs')
      .select('weight_kg')
      .eq('user_id', userId)
      .order('logged_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (latestWeight) {
      let shouldAdjust = false;
      let direction = 0;

      if (signals.goal.goal_type === 'lose_weight' && signals.weight_trend_delta_kg >= -0.2) {
        shouldAdjust = true;
        direction = -1;
      } else if (signals.goal.goal_type === 'gain_muscle' && signals.weight_trend_delta_kg <= 0.2) {
        shouldAdjust = true;
        direction = 1;
      }

      if (shouldAdjust) {
        const { data: recentAdjustment } = await admin
          .from('adaptation_events')
          .select('created_at')
          .eq('user_id', userId)
          .eq('event_type', 'nutrition_target_adjusted')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        const cooledDown =
          !recentAdjustment || daysSince(recentAdjustment.created_at) > NUTRITION_ADJUSTMENT_COOLDOWN_DAYS;

        if (cooledDown) {
          const calculated = calculateNutritionTargets({
            sex: signals.profile.sex,
            dateOfBirth: signals.profile.date_of_birth,
            heightCm: signals.profile.height_cm,
            weightKg: latestWeight.weight_kg,
            activityLevel: signals.goal.activity_level,
            goalType: signals.goal.goal_type,
          });

          const adjustedCalories = calculated.caloriesTarget + direction * 150;

          await admin.from('nutrition_targets').upsert(
            {
              user_id: userId,
              effective_date: toDateString(new Date()),
              calories_target: adjustedCalories,
              protein_target_g: calculated.proteinTargetG,
              carbs_target_g: calculated.carbsTargetG,
              fat_target_g: calculated.fatTargetG,
              source: 'ai_calculated',
            },
            { onConflict: 'user_id,effective_date' }
          );

          await admin.from('adaptation_events').insert({
            user_id: userId,
            coaching_signal_id: coachingSignalId,
            event_type: 'nutrition_target_adjusted',
            description:
              direction < 0
                ? "Your weight trend hasn't moved much despite the plan, so I nudged your calorie target down slightly."
                : "You're not gaining as expected, so I nudged your calorie target up slightly to support your goal.",
            payload: { new_calories_target: adjustedCalories },
          });
        }
      }
    }
  }

  if (
    signals.preferences &&
    signals.churn_risk === 'high' &&
    signals.preferences.coach_tone !== 'encouraging'
  ) {
    await admin.from('user_preferences').update({ coach_tone: 'encouraging' }).eq('user_id', userId);

    await admin.from('adaptation_events').insert({
      user_id: userId,
      coaching_signal_id: coachingSignalId,
      event_type: 'tone_adjusted',
      description:
        "Shifted to a more encouraging tone — it's been a while, and a supportive nudge felt right.",
      payload: { new_tone: 'encouraging' },
    });
  }
}

// deno-lint-ignore no-explicit-any
async function runForUser(admin: any, userId: string): Promise<void> {
  const signals = await computeSignalsForUser(admin, userId);

  const { data: signalRow, error: signalError } = await admin
    .from('coaching_signals')
    .insert({
      user_id: userId,
      adherence_pct: signals.adherence_pct,
      performance_trend: signals.performance_trend,
      weight_trend_delta_kg: signals.weight_trend_delta_kg,
      calorie_adherence_pct: signals.calorie_adherence_pct,
      skipped_workouts_streak: signals.skipped_workouts_streak,
      churn_risk: signals.churn_risk,
      deload_recommended: signals.deload_recommended,
    })
    .select('id')
    .single();
  if (signalError) throw signalError;

  await applyAdaptations(admin, userId, signalRow.id, signals);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const authHeader = req.headers.get('Authorization');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!authHeader || !serviceRoleKey || authHeader !== `Bearer ${serviceRoleKey}`) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const admin = createAdminClient();

  let targetUserIds: string[] = [];
  try {
    const body = await req.json().catch(() => ({}));
    if (body?.userId) {
      targetUserIds = [body.userId];
    } else {
      const { data: profiles } = await admin.from('profiles').select('id').eq('onboarding_completed', true);
      targetUserIds = (profiles ?? []).map((profile: { id: string }) => profile.id);
    }
  } catch (error) {
    console.error('personalization-engine failed to resolve target users', error);
  }

  const results: { userId: string; status: 'ok' | 'error'; error?: string }[] = [];

  for (const userId of targetUserIds) {
    try {
      await runForUser(admin, userId);
      results.push({ userId, status: 'ok' });
    } catch (error) {
      console.error(`personalization-engine failed for user ${userId}`, error);
      results.push({
        userId,
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  return new Response(JSON.stringify({ processed: results.length, results }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
});
