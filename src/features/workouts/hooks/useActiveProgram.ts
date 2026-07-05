import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';

export function useActiveProgram() {
  const userId = useSessionStore((state) => state.session?.user.id);

  return useQuery({
    queryKey: ['active-program', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('workout_programs')
        .select(
          `*,
          workout_days (
            *,
            workout_day_exercises (
              *,
              exercises (*)
            )
          )`
        )
        .eq('user_id', userId!)
        .eq('status', 'active')
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;

      const sortedDays = [...data.workout_days]
        .sort((a, b) => a.day_index - b.day_index)
        .map((day) => ({
          ...day,
          workout_day_exercises: [...day.workout_day_exercises].sort((a, b) => a.order_index - b.order_index),
        }));

      return { ...data, workout_days: sortedDays };
    },
    enabled: !!userId,
  });
}
