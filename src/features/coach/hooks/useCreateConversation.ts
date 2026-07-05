import { useMutation, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';
import type { Database } from '@/types/database.types';

type Channel = Database['public']['Tables']['chat_conversations']['Row']['channel'];

const GREETING =
  "Hey, I'm Jack — your AI coach. I'm here to help with your workouts, nutrition, and staying " +
  "consistent. What's on your mind today?";

export function useCreateConversation(channel: Channel) {
  const userId = useSessionStore((state) => state.session?.user.id);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const { data: conversation, error: conversationError } = await supabase
        .from('chat_conversations')
        .insert({ user_id: userId!, channel })
        .select()
        .single();
      if (conversationError) throw conversationError;

      const { error: messageError } = await supabase.from('chat_messages').insert({
        conversation_id: conversation.id,
        role: 'assistant',
        content: GREETING,
      });
      if (messageError) throw messageError;

      return conversation;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ongoing-conversation', userId, channel] });
    },
  });
}
