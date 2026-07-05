import { useMutation, useQueryClient } from '@tanstack/react-query';

import { sendVoiceMessage } from '@/services/voice/voice.service';

export function useSendVoiceMessage(conversationId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (audioUri: string) => sendVoiceMessage({ conversationId: conversationId!, audioUri }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversation-messages', conversationId] });
    },
  });
}
