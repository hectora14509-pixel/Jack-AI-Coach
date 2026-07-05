import { useMutation, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';

export interface CompleteWorkoutInput {
  status: 'completed' | 'skipped';
  perceivedEffort?: number;
}

export function useCompleteWorkout(logId: string) {
  const queryClient = useQueryClient();
  const userId = useSessionStore((state) => state.session?.user.id);

  return useMutation({
    mutationFn: async (input: CompleteWorkoutInput) => {
      const { error } = await supabase
        .from('workout_logs')
        .update({
          status: input.status,
          completed_at: new Date().toISOString(),
          perceived_effort: input.perceivedEffort,
        })
        .eq('id', logId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workout-session', logId] });
      queryClient.invalidateQueries({ queryKey: ['weekly-workout-count', userId] });
      queryClient.invalidateQueries({ queryKey: ['workout-history', userId] });
    },
  });
}
