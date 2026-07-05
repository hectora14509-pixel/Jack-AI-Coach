/**
 * Achievement unlock engine (Phase 10 — Viral Growth Activation). Triggered
 * nightly by pg_cron (see 0018_achievement_check_cron.sql) — mirrors the
 * personalization-engine's auth scheme and per-user loop structure.
 *
 * For each onboarded user, computes five metrics from existing tables
 * (completed workout count, longest habit streak, nutrition-logging streak,
 * rewarded referral count, weight lost since tracking began) and unlocks any
 * catalog achievement (public.achievements) whose criteria are now met.
 *
 * `first-referral` is unlocked immediately by revenuecat-webhook when a
 * referral is rewarded — this function's referral_count metric only exists
 * to catch multi-referral milestones like `referral-3`.
 */

import { corsHeaders } from '../_shared/cors.ts';
import { createAdminClient } from '../_shared/supabaseClients.ts';
import { calculateDailyStreak } from '../_shared/streaks.ts';

type Metric =
  'workout_count' | 'habit_streak_days' | 'nutrition_streak_days' | 'referral_count' | 'weight_loss_kg';

interface Criteria {
  metric: Metric;
  threshold: number;
  status?: string;
}

interface Achievement {
  id: string;
  slug: string;
  criteria: Criteria;
}

function toDateString(date: string): string {
  return date.slice(0, 10);
}

// deno-lint-ignore no-explicit-any
async function computeWorkoutCount(admin: any, userId: string): Promise<number> {
  const { count } = await admin
    .from('workout_logs')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('status', 'completed');
  return count ?? 0;
}

// deno-lint-ignore no-explicit-any
async function computeMaxHabitStreak(admin: any, userId: string): Promise<number> {
  const { data: habits } = await admin.from('habits').select('id').eq('user_id', userId);
  const habitIds = (habits ?? []).map((habit: { id: string }) => habit.id);
  if (habitIds.length === 0) return 0;

  const { data: logs } = await admin
    .from('habit_logs')
    .select('habit_id, logged_date')
    .in('habit_id', habitIds);

  const datesByHabit = new Map<string, Set<string>>();
  for (const log of logs ?? []) {
    const set = datesByHabit.get(log.habit_id) ?? new Set<string>();
    set.add(log.logged_date);
    datesByHabit.set(log.habit_id, set);
  }

  let max = 0;
  for (const dates of datesByHabit.values()) {
    max = Math.max(max, calculateDailyStreak(dates));
  }
  return max;
}

// deno-lint-ignore no-explicit-any
async function computeNutritionStreak(admin: any, userId: string): Promise<number> {
  const { data: mealLogs } = await admin.from('meal_logs').select('logged_at').eq('user_id', userId);
  const dates = new Set((mealLogs ?? []).map((log: { logged_at: string }) => toDateString(log.logged_at)));
  return calculateDailyStreak(dates);
}

// deno-lint-ignore no-explicit-any
async function computeRewardedReferralCount(admin: any, userId: string): Promise<number> {
  const { count } = await admin
    .from('referrals')
    .select('id', { count: 'exact', head: true })
    .eq('referrer_id', userId)
    .eq('status', 'rewarded');
  return count ?? 0;
}

// deno-lint-ignore no-explicit-any
async function computeWeightLossKg(admin: any, userId: string): Promise<number> {
  const [firstResult, latestResult] = await Promise.all([
    admin
      .from('weight_logs')
      .select('weight_kg')
      .eq('user_id', userId)
      .order('logged_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
    admin
      .from('weight_logs')
      .select('weight_kg')
      .eq('user_id', userId)
      .order('logged_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const first = firstResult.data?.weight_kg;
  const latest = latestResult.data?.weight_kg;
  if (first == null || latest == null || first === latest) return 0;
  return Math.max(0, Math.round((first - latest) * 10) / 10);
}

function meetsCriteria(criteria: Criteria, metrics: Record<Metric, number>): boolean {
  return metrics[criteria.metric] >= criteria.threshold;
}

// deno-lint-ignore no-explicit-any
async function runForUser(admin: any, userId: string, achievements: Achievement[]): Promise<number> {
  const { data: unlockedRows } = await admin
    .from('user_achievements')
    .select('achievement_id')
    .eq('user_id', userId);
  const unlockedIds = new Set(
    (unlockedRows ?? []).map((row: { achievement_id: string }) => row.achievement_id)
  );

  const pending = achievements.filter((achievement) => !unlockedIds.has(achievement.id));
  if (pending.length === 0) return 0;

  const metrics: Record<Metric, number> = {
    workout_count: await computeWorkoutCount(admin, userId),
    habit_streak_days: await computeMaxHabitStreak(admin, userId),
    nutrition_streak_days: await computeNutritionStreak(admin, userId),
    referral_count: await computeRewardedReferralCount(admin, userId),
    weight_loss_kg: await computeWeightLossKg(admin, userId),
  };

  const toUnlock = pending.filter((achievement) => meetsCriteria(achievement.criteria, metrics));
  if (toUnlock.length === 0) return 0;

  const { error } = await admin.from('user_achievements').upsert(
    toUnlock.map((achievement) => ({ user_id: userId, achievement_id: achievement.id })),
    { onConflict: 'user_id,achievement_id', ignoreDuplicates: true }
  );
  if (error) throw error;

  return toUnlock.length;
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

  const { data: achievementRows, error: achievementsError } = await admin
    .from('achievements')
    .select('id, slug, criteria');
  if (achievementsError) {
    return new Response(JSON.stringify({ error: achievementsError.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
  const achievements: Achievement[] = achievementRows ?? [];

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
    console.error('achievement-check failed to resolve target users', error);
  }

  const results: { userId: string; status: 'ok' | 'error'; unlocked?: number; error?: string }[] = [];

  for (const userId of targetUserIds) {
    try {
      const unlocked = await runForUser(admin, userId, achievements);
      results.push({ userId, status: 'ok', unlocked });
    } catch (error) {
      console.error(`achievement-check failed for user ${userId}`, error);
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
