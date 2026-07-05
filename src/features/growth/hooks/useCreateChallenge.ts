import { useMutation, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';
import type { Database } from '@/types/database.types';

export interface CreateChallengeInput {
  name: string;
  description?: string;
  challengeType: Database['public']['Tables']['challenges']['Row']['challenge_type'];
  startDate: string;
  endDate: string;
  isPublic: boolean;
}

export function useCreateChallenge() {
  const userId = useSessionStore((state) => state.session?.user.id);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateChallengeInput) => {
      const { data: challenge, error } = await supabase
        .from('challenges')
        .insert({
          created_by: userId!,
          name: input.name,
          description: input.description,
          challenge_type: input.challengeType,
          start_date: input.startDate,
          end_date: input.endDate,
          is_public: input.isPublic,
        })
        .select('*')
        .single();
      if (error) throw error;

      const { error: participantError } = await supabase.from('challenge_participants').insert({
        challenge_id: challenge.id,
        user_id: userId!,
        status: 'active',
      });
      if (participantError) throw participantError;

      return challenge;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['public-challenges', userId] });
      queryClient.invalidateQueries({ queryKey: ['my-challenges', userId] });
    },
  });
}
