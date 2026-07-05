/**
 * Receives RevenueCat webhook events and mirrors entitlement state into
 * `subscriptions` so the rest of the app can gate features with a plain
 * Postgres read (see 0010_commerce.sql). Every event is also logged to the
 * append-only `entitlement_events` table for audit/debugging, and that log
 * doubles as the idempotency check (revenuecat_event_id is unique).
 *
 * Authenticated via RevenueCat's recommended HMAC-SHA256 signature scheme
 * (X-RevenueCat-Webhook-Signature: t=<unix_ts>,v1=<hex_hmac>), not a
 * Supabase JWT — see supabase/config.toml for the matching verify_jwt=false
 * override this function needs.
 *
 * Also completes the growth loop (Phase 10): a referral only counts once the
 * referred user actually subscribes, so the first time their entitlement
 * goes active, any pending `referrals` row for them is marked
 * completed+rewarded and the referrer's `first-referral` achievement is
 * unlocked directly (the nightly achievement-check function only needs to
 * catch multi-referral milestones like `referral-3`).
 */

import { corsHeaders } from '../_shared/cors.ts';
import { createAdminClient } from '../_shared/supabaseClients.ts';

const SIGNATURE_TOLERANCE_SECONDS = 300;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ACTIVE_EVENT_TYPES = new Set([
  'INITIAL_PURCHASE',
  'RENEWAL',
  'UNCANCELLATION',
  'PRODUCT_CHANGE',
  'SUBSCRIPTION_EXTENDED',
  'NON_RENEWING_PURCHASE',
  'TEMPORARY_ENTITLEMENT_GRANT',
]);

function mapEventTypeToStatus(
  eventType: string
): 'active' | 'cancelled' | 'expired' | 'billing_issue' | null {
  if (ACTIVE_EVENT_TYPES.has(eventType)) return 'active';
  if (eventType === 'CANCELLATION') return 'cancelled';
  if (eventType === 'EXPIRATION') return 'expired';
  if (eventType === 'BILLING_ISSUE') return 'billing_issue';
  return null;
}

function mapStore(store: string | undefined): 'app_store' | 'play_store' | null {
  if (store === 'APP_STORE') return 'app_store';
  if (store === 'PLAY_STORE') return 'play_store';
  return null;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i += 1) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

async function verifySignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string
): Promise<boolean> {
  if (!signatureHeader) return false;

  const parts = Object.fromEntries(
    signatureHeader.split(',').map((part) => {
      const [key, value] = part.split('=');
      return [key, value];
    })
  );

  const timestamp = parts.t;
  const providedSignature = parts.v1;
  if (!timestamp || !providedSignature) return false;

  const ageSeconds = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(ageSeconds) || ageSeconds > SIGNATURE_TOLERANCE_SECONDS) return false;

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signatureBytes = await crypto.subtle.sign('HMAC', key, encoder.encode(`${timestamp}.${rawBody}`));
  const computedSignature = Array.from(new Uint8Array(signatureBytes))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');

  return timingSafeEqual(computedSignature, providedSignature);
}

// deno-lint-ignore no-explicit-any
async function rewardReferralIfPending(admin: any, referredId: string): Promise<void> {
  const { data: referral } = await admin
    .from('referrals')
    .select('id, referrer_id')
    .eq('referred_id', referredId)
    .eq('status', 'pending')
    .maybeSingle();

  if (!referral) return;

  await admin
    .from('referrals')
    .update({
      status: 'rewarded',
      completed_at: new Date().toISOString(),
      reward_granted_at: new Date().toISOString(),
    })
    .eq('id', referral.id);

  const { data: achievement } = await admin
    .from('achievements')
    .select('id')
    .eq('slug', 'first-referral')
    .maybeSingle();

  if (achievement) {
    await admin
      .from('user_achievements')
      .upsert(
        { user_id: referral.referrer_id, achievement_id: achievement.id },
        { onConflict: 'user_id,achievement_id', ignoreDuplicates: true }
      );
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const rawBody = await req.text();
  const webhookSecret = Deno.env.get('REVENUECAT_WEBHOOK_SECRET');

  if (webhookSecret) {
    const signatureHeader = req.headers.get('X-RevenueCat-Webhook-Signature');
    const isValid = await verifySignature(rawBody, signatureHeader, webhookSecret);
    if (!isValid) {
      return new Response(JSON.stringify({ error: 'Invalid signature' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
  } else {
    console.warn('REVENUECAT_WEBHOOK_SECRET is not set — accepting webhook without verification');
  }

  const admin = createAdminClient();

  try {
    const body = JSON.parse(rawBody);
    const event = body?.event;
    if (!event) {
      return new Response(JSON.stringify({ error: 'Missing event' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const appUserId: string | undefined = event.app_user_id;

    const { error: logError } = await admin.from('entitlement_events').insert({
      user_id: appUserId && UUID_PATTERN.test(appUserId) ? appUserId : null,
      revenuecat_event_id: event.id,
      event_type: event.type,
      raw_payload: body,
    });

    if (logError) {
      // Unique violation on revenuecat_event_id: RevenueCat retried a
      // delivery we already processed. Acknowledge without reprocessing.
      if (logError.code === '23505') {
        return new Response(JSON.stringify({ received: true, duplicate: true }), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      throw logError;
    }

    const newStatus = mapEventTypeToStatus(event.type);

    if (newStatus && appUserId && UUID_PATTERN.test(appUserId)) {
      const { error: upsertError } = await admin.from('subscriptions').upsert(
        {
          user_id: appUserId,
          revenuecat_app_user_id: appUserId,
          product_id: event.product_id ?? null,
          entitlement_id: event.entitlement_ids?.[0] ?? null,
          status: newStatus,
          store: mapStore(event.store),
          current_period_start: event.purchased_at_ms ? new Date(event.purchased_at_ms).toISOString() : null,
          current_period_end: event.expiration_at_ms ? new Date(event.expiration_at_ms).toISOString() : null,
          will_renew: newStatus === 'active',
        },
        { onConflict: 'user_id' }
      );

      if (upsertError) {
        // Log but still acknowledge the webhook — a malformed/unknown user
        // shouldn't cause RevenueCat to keep retrying delivery forever.
        console.error('Failed to upsert subscription', upsertError);
      } else if (newStatus === 'active') {
        try {
          await rewardReferralIfPending(admin, appUserId);
        } catch (error) {
          console.error('Referral reward failed', error);
        }
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('revenuecat-webhook failed', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
