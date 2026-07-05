import { useMutation, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';

export function useJoinChallenge(challengeId: string) {
  const userId = useSessionStore((state) => state.session?.user.id);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('challenge_participants').insert({
        challenge_id: challengeId,
        user_id: userId!,
        status: 'active',
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenge', challengeId, userId] });
      queryClient.invalidateQueries({ queryKey: ['my-challenges', userId] });
    },
  });
}
