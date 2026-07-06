/**
 * Engagement notification dispatcher (Phase 11). Triggered every 10 minutes
 * by pg_cron (see 0019_notification_cron.sql) — mirrors the auth scheme used
 * by the other scheduled functions.
 *
 * Two jobs per run:
 * 1. Send any due notification_schedule rows (status='pending', scheduled_for
 *    <= now) created by the nightly notification-scheduler.
 * 2. Scan user_achievements unlocked in the lookback window (Phase 10, read
 *    only — not modified) and create+send an achievement_unlocked
 *    notification for each one not already covered by a schedule row. This
 *    is what makes achievement unlocks feel near-real-time despite the
 *    achievement-check engine itself only running nightly for the
 *    multi-referral/streak-count achievements, and despite the
 *    revenuecat-webhook's immediate first-referral unlock — neither of those
 *    Phase 9/10 files had to be touched to wire this up.
 */

import { corsHeaders } from '../_shared/cors.ts';
import { createAdminClient } from '../_shared/supabaseClients.ts';
import { sendExpoPushNotifications, type ExpoPushMessage } from '../_shared/expoPush.ts';

const DISPATCH_LOOKBACK_MS = 15 * 60 * 1000;
const MAX_DUE_NOTIFICATIONS = 500;

interface NotificationRow {
  id: string;
  user_id: string;
  notification_type: string;
  payload: { title?: string; body?: string; [key: string]: unknown } | null;
}

// deno-lint-ignore no-explicit-any
async function scheduleAchievementUnlocks(admin: any, lookbackIso: string): Promise<NotificationRow[]> {
  const { data: recentUnlocks } = await admin
    .from('user_achievements')
    .select('user_id, achievement_id, unlocked_at, achievements (name, description)')
    .gte('unlocked_at', lookbackIso);

  if (!recentUnlocks || recentUnlocks.length === 0) return [];

  const { data: existing } = await admin
    .from('notification_schedule')
    .select('user_id, payload')
    .eq('notification_type', 'achievement_unlocked')
    .gte('created_at', lookbackIso);

  const alreadyNotified = new Set(
    (existing ?? []).map(
      (row: { user_id: string; payload: { achievement_id?: string } }) =>
        `${row.user_id}:${row.payload?.achievement_id}`
    )
  );

  const created: NotificationRow[] = [];

  for (const unlock of recentUnlocks) {
    const key = `${unlock.user_id}:${unlock.achievement_id}`;
    if (alreadyNotified.has(key)) continue;

    const achievement = unlock.achievements as { name: string; description: string } | null;
    const title = 'Achievement unlocked!';
    const body = achievement ? `You earned "${achievement.name}" 🏆` : 'You unlocked a new achievement 🏆';

    const { data: inserted, error } = await admin
      .from('notification_schedule')
      .insert({
        user_id: unlock.user_id,
        notification_type: 'achievement_unlocked',
        scheduled_for: new Date().toISOString(),
        payload: { title, body, achievement_id: unlock.achievement_id },
      })
      .select('id, user_id, notification_type, payload')
      .single();

    if (error) {
      console.error('Failed to schedule achievement_unlocked notification', error);
      continue;
    }
    created.push(inserted);
  }

  return created;
}

// deno-lint-ignore no-explicit-any
async function sendDueNotifications(admin: any, notifications: NotificationRow[]): Promise<void> {
  if (notifications.length === 0) return;

  const userIds = [...new Set(notifications.map((notification) => notification.user_id))];
  const { data: tokens } = await admin
    .from('push_tokens')
    .select('user_id, expo_push_token')
    .in('user_id', userIds);

  const tokensByUser = new Map<string, string[]>();
  for (const token of tokens ?? []) {
    const list = tokensByUser.get(token.user_id) ?? [];
    list.push(token.expo_push_token);
    tokensByUser.set(token.user_id, list);
  }

  const messages: ExpoPushMessage[] = [];
  const sentIds: string[] = [];
  const cancelledIds: string[] = [];

  for (const notification of notifications) {
    const userTokens = tokensByUser.get(notification.user_id) ?? [];
    if (userTokens.length === 0) {
      cancelledIds.push(notification.id);
      continue;
    }

    for (const token of userTokens) {
      messages.push({
        to: token,
        title: notification.payload?.title ?? 'Jack',
        body: notification.payload?.body ?? 'You have a new update.',
        sound: 'default',
        data: { type: notification.notification_type },
      });
    }
    sentIds.push(notification.id);
  }

  if (messages.length > 0) {
    await sendExpoPushNotifications(messages);
  }

  if (sentIds.length > 0) {
    await admin.from('notification_schedule').update({ status: 'sent' }).in('id', sentIds);
  }
  if (cancelledIds.length > 0) {
    await admin.from('notification_schedule').update({ status: 'cancelled' }).in('id', cancelledIds);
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
  const lookbackIso = new Date(Date.now() - DISPATCH_LOOKBACK_MS).toISOString();

  try {
    const achievementNotifications = await scheduleAchievementUnlocks(admin, lookbackIso);

    const { data: dueNotifications, error: dueError } = await admin
      .from('notification_schedule')
      .select('id, user_id, notification_type, payload')
      .eq('status', 'pending')
      .lte('scheduled_for', new Date().toISOString())
      .order('scheduled_for', { ascending: true })
      .limit(MAX_DUE_NOTIFICATIONS);
    if (dueError) throw dueError;

    const allNotifications = [...(dueNotifications ?? []), ...achievementNotifications];
    await sendDueNotifications(admin, allNotifications);

    return new Response(JSON.stringify({ dispatched: allNotifications.length }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('notification-dispatch failed', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
