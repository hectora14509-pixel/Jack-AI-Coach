import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';

export function useRecentAdaptations(limit = 5) {
  const userId = useSessionStore((state) => state.session?.user.id);

  return useQuery({
    queryKey: ['recent-adaptations', userId, limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('adaptation_events')
        .select('*')
        .eq('user_id', userId!)
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!userId,
  });
}
