// Must match DEFAULT_VOICE_ID in supabase/functions/_shared/elevenlabs.ts.
// Duplicated because Deno (Edge Functions) and the Expo app are separate
// runtimes that can't share a module for a single constant. Update both if
// this changes. Recorded into voice_sessions.tts_voice_id for future
// per-user voice preference.
export const DEFAULT_VOICE_ID = 'pNInz6obpgDQGcFmaJgB';
