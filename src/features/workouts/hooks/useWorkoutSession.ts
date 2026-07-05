import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';

export function useWorkoutSession(logId: string) {
  return useQuery({
    queryKey: ['workout-session', logId],
    queryFn: async () => {
      const { data: log, error: logError } = await supabase
        .from('workout_logs')
        .select('*')
        .eq('id', logId)
        .single();
      if (logError) throw logError;

      const { data: dayExercises, error: dayExercisesError } = await supabase
        .from('workout_day_exercises')
        .select('*, exercises (*)')
        .eq('workout_day_id', log.workout_day_id!)
        .order('order_index');
      if (dayExercisesError) throw dayExercisesError;

      const { data: loggedSets, error: loggedSetsError } = await supabase
        .from('workout_log_sets')
        .select('*')
        .eq('workout_log_id', logId)
        .order('set_index');
      if (loggedSetsError) throw loggedSetsError;

      return {
        log,
        dayExercises: dayExercises ?? [],
        loggedSets: loggedSets ?? [],
      };
    },
    enabled: !!logId,
  });
}
