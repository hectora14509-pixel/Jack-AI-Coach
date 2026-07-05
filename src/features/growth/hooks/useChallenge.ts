import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';

export function useChallenge(challengeId: string | undefined) {
  const userId = useSessionStore((state) => state.session?.user.id);

  return useQuery({
    queryKey: ['challenge', challengeId, userId],
    queryFn: async () => {
      const [challengeResult, participantsResult, ownParticipationResult] = await Promise.all([
        supabase.from('challenges').select('*').eq('id', challengeId!).single(),
        supabase
          .from('challenge_participants')
          .select('id', { count: 'exact', head: true })
          .eq('challenge_id', challengeId!),
        supabase
          .from('challenge_participants')
          .select('*')
          .eq('challenge_id', challengeId!)
          .eq('user_id', userId!)
          .maybeSingle(),
      ]);
      if (challengeResult.error) throw challengeResult.error;
      if (ownParticipationResult.error) throw ownParticipationResult.error;

      return {
        challenge: challengeResult.data,
        participantCount: participantsResult.count ?? 0,
        ownParticipation: ownParticipationResult.data,
      };
    },
    enabled: !!challengeId && !!userId,
  });
}
