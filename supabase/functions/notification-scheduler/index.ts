/**
 * Engagement notification scheduler (Phase 11). Triggered nightly by pg_cron
 * (see 0019_notification_cron.sql) shortly after achievement-check — mirrors
 * the personalization-engine/achievement-check auth scheme and per-user loop.
 *
 * For each onboarded user with notification_opt_in = true, decides what to
 * schedule for the day that's just started (UTC) and inserts rows into
 * notification_schedule with scheduled_for set to a time later that day.
 * notification-dispatch (a separate, frequent cron) sends whatever's due.
 *
 * Deliberately reuses existing signals rather than tracking new state:
 * - workout_reminder vs daily_coaching is decided from coaching_signals
 *   .adherence_pct (Phase 8) — there's no calendar-based workout schedule in
 *   this app's data model (workout_days uses a rotating day_index, not
 *   day_of_week), so "behind pace this week" stands in for "has a workout
 *   scheduled today."
 * - streak_risk vs habit_reminder is decided from the user's longest active
 *   habit streak (reusing the shared streak calculator ported in Phase 10).
 * - re_engagement reuses coaching_signals.churn_risk and takes priority over
 *   the other two that day (an already-disengaged user doesn't need three
 *   nudges).
 *
 * Known v1 limitation: because this runs once nightly and doesn't re-check
 * at send time, a reminder can still arrive after the user has already done
 * the thing it's reminding them about that day.
 */

import { corsHeaders } from '../_shared/cors.ts';
import { createAdminClient } from '../_shared/supabaseClients.ts';
import { calculateDailyStreak } from '../_shared/streaks.ts';

type NotificationType =
  'daily_coaching' | 'workout_reminder' | 'habit_reminder' | 'streak_risk' | 're_engagement';

const STREAK_RISK_THRESHOLD_DAYS = 3;
const WORKOUT_REMINDER_ADHERENCE_THRESHOLD = 70;
const RE_ENGAGEMENT_DEDUPE_DAYS = 3;

const PREFERRED_TIME_HOUR_UTC: Record<string, number> = {
  morning: 8,
  afternoon: 13,
  evening: 18,
  flexible: 10,
};
const HABIT_HOUR_UTC = 20;
const RE_ENGAGEMENT_HOUR_UTC = 15;

const DAILY_COACHING_MESSAGES: Record<string, string[]> = {
  encouraging: [
    "Ready when you are — let's make today count! 💪",
    "Jack's here if you want to check in or plan your day.",
    "Small steps today add up to big results. Let's go!",
  ],
  direct: [
    'Time to check in with your plan for today.',
    "Your goals don't wait. Let's get to work.",
    "Quick check-in: what's today's plan?",
  ],
  playful: [
    "Guess who's got ideas for today? 😏 Tap in.",
    "Jack's ready to chat whenever you are!",
    "Today's a good day to level up. Just saying.",
  ],
};

function scheduledTimeToday(hourUtc: number): string {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hourUtc, 0, 0)
  ).toISOString();
}

function utcDayStart(daysAgo = 0): string {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - daysAgo)
  ).toISOString();
}

// deno-lint-ignore no-explicit-any
async function hasScheduledToday(admin: any, userId: string, type: NotificationType): Promise<boolean> {
  const { count } = await admin
    .from('notification_schedule')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('notification_type', type)
    .gte('created_at', utcDayStart());
  return (count ?? 0) > 0;
}

// deno-lint-ignore no-explicit-any
async function hasRecentReEngagement(admin: any, userId: string): Promise<boolean> {
  const { count } = await admin
    .from('notification_schedule')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('notification_type', 're_engagement')
    .gte('created_at', utcDayStart(RE_ENGAGEMENT_DEDUPE_DAYS));
  return (count ?? 0) > 0;
}

interface ScheduleInput {
  userId: string;
  notificationType: NotificationType;
  scheduledFor: string;
  title: string;
  body: string;
  extra?: Record<string, unknown>;
}

// deno-lint-ignore no-explicit-any
async function insertSchedule(admin: any, input: ScheduleInput): Promise<void> {
  const { error } = await admin.from('notification_schedule').insert({
    user_id: input.userId,
    notification_type: input.notificationType,
    scheduled_for: input.scheduledFor,
    payload: { title: input.title, body: input.body, ...input.extra },
  });
  if (error) throw error;
}

// deno-lint-ignore no-explicit-any
async function computeMaxHabitStreak(admin: any, userId: string): Promise<number> {
  const { data: habits } = await admin
    .from('habits')
    .select('id')
    .eq('user_id', userId)
    .eq('is_active', true);
  const habitIds = (habits ?? []).map((habit: { id: string }) => habit.id);
  if (habitIds.length === 0) return -1;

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
async function runForUser(admin: any, userId: string): Promise<void> {
  const { data: preferences } = await admin
    .from('user_preferences')
    .select('preferred_workout_time, coach_tone, notification_opt_in')
    .eq('user_id', userId)
    .single();

  if (!preferences || !preferences.notification_opt_in) return;

  const { data: latestSignal } = await admin
    .from('coaching_signals')
    .select('adherence_pct, churn_risk')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (latestSignal?.churn_risk === 'high' && !(await hasRecentReEngagement(admin, userId))) {
    await insertSchedule(admin, {
      userId,
      notificationType: 're_engagement',
      scheduledFor: scheduledTimeToday(RE_ENGAGEMENT_HOUR_UTC),
      title: 'Jack misses you',
      body: "It's been a while — come back and keep building momentum with Jack.",
    });
    return;
  }

  const preferredHour =
    PREFERRED_TIME_HOUR_UTC[preferences.preferred_workout_time] ?? PREFERRED_TIME_HOUR_UTC.flexible;

  const { data: activeProgram } = await admin
    .from('workout_programs')
    .select('id')
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle();

  if (
    activeProgram &&
    latestSignal?.adherence_pct != null &&
    latestSignal.adherence_pct < WORKOUT_REMINDER_ADHERENCE_THRESHOLD &&
    !(await hasScheduledToday(admin, userId, 'workout_reminder'))
  ) {
    await insertSchedule(admin, {
      userId,
      notificationType: 'workout_reminder',
      scheduledFor: scheduledTimeToday(preferredHour),
      title: 'Workout time',
      body: "Your training program is waiting — let's get a session in today.",
    });
  } else if (!(await hasScheduledToday(admin, userId, 'daily_coaching'))) {
    const messages = DAILY_COACHING_MESSAGES[preferences.coach_tone] ?? DAILY_COACHING_MESSAGES.encouraging;
    const message = messages[new Date().getUTCDate() % messages.length];
    await insertSchedule(admin, {
      userId,
      notificationType: 'daily_coaching',
      scheduledFor: scheduledTimeToday(preferredHour),
      title: 'Jack',
      body: message,
    });
  }

  const maxHabitStreak = await computeMaxHabitStreak(admin, userId);
  if (maxHabitStreak < 0) return;

  if (
    maxHabitStreak >= STREAK_RISK_THRESHOLD_DAYS &&
    !(await hasScheduledToday(admin, userId, 'streak_risk'))
  ) {
    await insertSchedule(admin, {
      userId,
      notificationType: 'streak_risk',
      scheduledFor: scheduledTimeToday(HABIT_HOUR_UTC),
      title: 'Streak at risk',
      body: `Your ${maxHabitStreak}-day streak is on the line — log it before the day ends! 🔥`,
      extra: { streak: maxHabitStreak },
    });
  } else if (!(await hasScheduledToday(admin, userId, 'habit_reminder'))) {
    await insertSchedule(admin, {
      userId,
      notificationType: 'habit_reminder',
      scheduledFor: scheduledTimeToday(HABIT_HOUR_UTC),
      title: "Don't forget",
      body: "You've got habits to check off today — keep the momentum going.",
    });
  }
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
    console.error('notification-scheduler failed to resolve target users', error);
  }

  const results: { userId: string; status: 'ok' | 'error'; error?: string }[] = [];

  for (const userId of targetUserIds) {
    try {
      await runForUser(admin, userId);
      results.push({ userId, status: 'ok' });
    } catch (error) {
      console.error(`notification-scheduler failed for user ${userId}`, error);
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
