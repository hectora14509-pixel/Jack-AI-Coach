import { useRef } from 'react';

import { DEFAULT_VOICE_ID } from '@/features/voice/voice.constants';
import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';

/**
 * Tracks a voice_sessions row across a screen visit: created when the user
 * opens the voice screen, finalized (ended_at + duration) when they leave.
 * Separate from the chat_conversations lifecycle, which stays perpetual —
 * this is purely UI-session bookkeeping, matching what voice_sessions was
 * built for in Phase 0.
 */
export function useVoiceSession(conversationId: string | undefined) {
  const userId = useSessionStore((state) => state.session?.user.id);
  const sessionIdRef = useRef<string | null>(null);
  const startedAtRef = useRef<number | null>(null);

  const start = async () => {
    if (!userId || !conversationId || sessionIdRef.current) return;

    const { data, error } = await supabase
      .from('voice_sessions')
      .insert({
        conversation_id: conversationId,
        user_id: userId,
        stt_provider: 'openai_whisper',
        tts_provider: 'elevenlabs',
        tts_voice_id: DEFAULT_VOICE_ID,
      })
      .select('id')
      .single();

    if (!error && data) {
      sessionIdRef.current = data.id;
      startedAtRef.current = Date.now();
    }
  };

  const finish = async () => {
    if (!sessionIdRef.current || !startedAtRef.current) return;

    const durationSeconds = Math.round((Date.now() - startedAtRef.current) / 1000);
    const sessionId = sessionIdRef.current;
    sessionIdRef.current = null;
    startedAtRef.current = null;

    await supabase
      .from('voice_sessions')
      .update({ ended_at: new Date().toISOString(), duration_seconds: durationSeconds })
      .eq('id', sessionId);
  };

  return { start, finish };
}
