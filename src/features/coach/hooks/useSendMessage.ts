import { useMutation, useQueryClient } from '@tanstack/react-query';

import { sendCoachMessage } from '@/services/coach/coach.service';
import type { Database } from '@/types/database.types';

type ChatMessageRow = Database['public']['Tables']['chat_messages']['Row'];

export function useSendMessage(conversationId: string | undefined) {
  const queryClient = useQueryClient();
  const queryKey = ['conversation-messages', conversationId];

  return useMutation({
    mutationFn: (message: string) => sendCoachMessage({ conversationId: conversationId!, message }),
    onMutate: async (message: string) => {
      if (!conversationId) return;
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<ChatMessageRow[]>(queryKey);

      const optimisticMessage: ChatMessageRow = {
        id: `optimistic-${Date.now()}`,
        conversation_id: conversationId,
        role: 'user',
        content: message,
        audio_url: null,
        created_at: new Date().toISOString(),
      };

      queryClient.setQueryData<ChatMessageRow[]>(queryKey, (old = []) => [...old, optimisticMessage]);
      return { previous };
    },
    onError: (_error, _message, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKey, context.previous);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });
}
