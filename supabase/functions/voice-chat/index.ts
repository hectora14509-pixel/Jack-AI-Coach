import { z } from 'npm:zod@^4';

import { corsHeaders } from '../_shared/cors.ts';
import { synthesizeSpeech } from '../_shared/elevenlabs.ts';
import { generateJackReply } from '../_shared/jackAssistant.ts';
import { transcribeAudio } from '../_shared/openai.ts';
import { createAdminClient, createUserClient } from '../_shared/supabaseClients.ts';

const conversationIdSchema = z.string().uuid();

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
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

    const form = await req.formData();
    const conversationId = conversationIdSchema.parse(form.get('conversationId'));
    const audio = form.get('audio');

    if (!(audio instanceof File) && !(audio instanceof Blob)) {
      return new Response(JSON.stringify({ error: 'Missing audio file' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const admin = createAdminClient();

    // Verify the conversation belongs to this user before writing to it.
    const { data: conversation, error: conversationError } = await admin
      .from('chat_conversations')
      .select('id, user_id')
      .eq('id', conversationId)
      .single();

    if (conversationError || !conversation || conversation.user_id !== user.id) {
      return new Response(JSON.stringify({ error: 'Conversation not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const transcript = await transcribeAudio(audio, 'recording.m4a');
    if (!transcript || !transcript.trim()) {
      return new Response(JSON.stringify({ error: "Didn't catch that — try again." }), {
        status: 422,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const assistantMessage = await generateJackReply(admin, user.id, conversationId, transcript.trim());

    const audioBuffer = await synthesizeSpeech(assistantMessage.content);
    const audioBase64 = audioBuffer ? arrayBufferToBase64(audioBuffer) : null;

    return new Response(
      JSON.stringify({ conversationId, transcript: transcript.trim(), assistantMessage, audioBase64 }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('voice-chat failed', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
