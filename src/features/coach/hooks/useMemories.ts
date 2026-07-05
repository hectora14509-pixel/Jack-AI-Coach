import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';

export function useMemories() {
  const userId = useSessionStore((state) => state.session?.user.id);

  return useQuery({
    queryKey: ['ai-memories', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_memory')
        .select('*')
        .eq('user_id', userId!)
        .eq('status', 'active')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!userId,
  });
}
