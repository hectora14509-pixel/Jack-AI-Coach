import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';
import { startOfWeek } from '@/utils/date';

export function useWeeklyWorkoutCount() {
  const userId = useSessionStore((state) => state.session?.user.id);

  return useQuery({
    queryKey: ['weekly-workout-count', userId],
    queryFn: async () => {
      const { count, error } = await supabase
        .from('workout_logs')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId!)
        .eq('status', 'completed')
        .gte('started_at', startOfWeek().toISOString());
      if (error) throw error;
      return count ?? 0;
    },
    enabled: !!userId,
  });
}
