import { useMutation, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';

export interface LogSetInput {
  exerciseId: string;
  setIndex: number;
  repsCompleted: number;
  weightKg?: number;
}

export function useLogSet(logId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: LogSetInput) => {
      const { error } = await supabase.from('workout_log_sets').insert({
        workout_log_id: logId,
        exercise_id: input.exerciseId,
        set_index: input.setIndex,
        reps_completed: input.repsCompleted,
        weight_kg: input.weightKg,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workout-session', logId] });
    },
  });
}
