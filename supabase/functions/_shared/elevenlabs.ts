/**
 * Thin service layer around the ElevenLabs Text-to-Speech HTTP API, mirroring
 * how _shared/openai.ts wraps OpenAI — one place that knows the request/
 * response shape for voice-chat to call.
 */

// ElevenLabs premade voice "Adam" — a warm, professional male voice fitting
// Jack's personality. Override with ELEVENLABS_VOICE_ID once a custom/cloned
// voice is set up (matches voice_sessions.tts_voice_id for future per-user
// voice preference).
export const DEFAULT_VOICE_ID = 'pNInz6obpgDQGcFmaJgB';

export async function synthesizeSpeech(text: string): Promise<ArrayBuffer | null> {
  const apiKey = Deno.env.get('ELEVENLABS_API_KEY');
  if (!apiKey) {
    console.error('ELEVENLABS_API_KEY is not configured');
    return null;
  }

  const voiceId = Deno.env.get('ELEVENLABS_VOICE_ID') ?? DEFAULT_VOICE_ID;

  try {
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_turbo_v2_5',
        voice_settings: { stability: 0.5, similarity_boost: 0.75 },
      }),
    });

    if (!response.ok) {
      console.error('ElevenLabs TTS request failed', await response.text());
      return null;
    }

    return await response.arrayBuffer();
  } catch (error) {
    console.error('ElevenLabs TTS request threw', error);
    return null;
  }
}
