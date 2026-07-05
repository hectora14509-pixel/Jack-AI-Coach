import { useMutation } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';

export function useStartWorkout() {
  const userId = useSessionStore((state) => state.session?.user.id);

  return useMutation({
    mutationFn: async (workoutDayId: string) => {
      const { data, error } = await supabase
        .from('workout_logs')
        .insert({ user_id: userId!, workout_day_id: workoutDayId, status: 'in_progress' })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
  });
}
