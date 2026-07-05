import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';

export function useWorkoutHistory() {
  const userId = useSessionStore((state) => state.session?.user.id);

  return useQuery({
    queryKey: ['workout-history', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('workout_logs')
        .select('*, workout_days (name)')
        .eq('user_id', userId!)
        .in('status', ['completed', 'skipped'])
        .order('started_at', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!userId,
  });
}
