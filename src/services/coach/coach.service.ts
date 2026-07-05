import { supabase } from '@/services/supabase/client';
import type { Database } from '@/types/database.types';

type ChatMessageRow = Database['public']['Tables']['chat_messages']['Row'];

export interface SendMessagePayload {
  conversationId: string;
  message: string;
}

export interface SendMessageResponse {
  conversationId: string;
  assistantMessage: ChatMessageRow;
}

export async function sendCoachMessage(payload: SendMessagePayload): Promise<SendMessageResponse> {
  const { data, error } = await supabase.functions.invoke<SendMessageResponse>('coach-chat', {
    body: payload,
  });
  if (error) throw error;
  if (!data) throw new Error('coach-chat returned no data');
  return data;
}
