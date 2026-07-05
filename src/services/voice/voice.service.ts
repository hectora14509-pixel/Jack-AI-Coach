import { supabase } from '@/services/supabase/client';
import type { Database } from '@/types/database.types';

type ChatMessageRow = Database['public']['Tables']['chat_messages']['Row'];

export interface SendVoiceMessagePayload {
  conversationId: string;
  audioUri: string;
}

export interface SendVoiceMessageResponse {
  conversationId: string;
  transcript: string;
  assistantMessage: ChatMessageRow;
  audioBase64: string | null;
}

export async function sendVoiceMessage(payload: SendVoiceMessagePayload): Promise<SendVoiceMessageResponse> {
  const formData = new FormData();
  formData.append('conversationId', payload.conversationId);
  // React Native's FormData accepts this { uri, name, type } shape for file
  // uploads — it isn't a real DOM Blob, hence the cast.
  formData.append('audio', {
    uri: payload.audioUri,
    name: 'recording.m4a',
    type: 'audio/m4a',
  } as unknown as Blob);

  const { data, error } = await supabase.functions.invoke<SendVoiceMessageResponse>('voice-chat', {
    body: formData,
  });
  if (error) throw error;
  if (!data) throw new Error('voice-chat returned no data');
  return data;
}
