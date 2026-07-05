import { useMutation, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';

export function useMarkChallengeComplete(challengeId: string) {
  const userId = useSessionStore((state) => state.session?.user.id);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('challenge_participants')
        .update({ status: 'completed' })
        .eq('challenge_id', challengeId)
        .eq('user_id', userId!);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenge', challengeId, userId] });
      queryClient.invalidateQueries({ queryKey: ['my-challenges', userId] });
    },
  });
}
