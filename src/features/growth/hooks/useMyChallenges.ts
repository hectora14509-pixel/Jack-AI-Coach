import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';

export function useMyChallenges() {
  const userId = useSessionStore((state) => state.session?.user.id);

  return useQuery({
    queryKey: ['my-challenges', userId],
    queryFn: async () => {
      const { data: participations, error: participationsError } = await supabase
        .from('challenge_participants')
        .select('challenge_id, status')
        .eq('user_id', userId!);
      if (participationsError) throw participationsError;
      if (!participations || participations.length === 0) return [];

      const { data: challenges, error: challengesError } = await supabase
        .from('challenges')
        .select('*')
        .in(
          'id',
          participations.map((participation) => participation.challenge_id)
        )
        .order('start_date', { ascending: false });
      if (challengesError) throw challengesError;

      const statusByChallenge = new Map(
        participations.map((participation) => [participation.challenge_id, participation.status])
      );

      return (challenges ?? []).map((challenge) => ({
        ...challenge,
        participantStatus: statusByChallenge.get(challenge.id)!,
      }));
    },
    enabled: !!userId,
  });
}
