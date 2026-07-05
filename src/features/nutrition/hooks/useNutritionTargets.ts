import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';
import { toDateString } from '@/utils/date';

export function useNutritionTargets() {
  const userId = useSessionStore((state) => state.session?.user.id);

  return useQuery({
    queryKey: ['nutrition-targets', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('nutrition_targets')
        .select('*')
        .eq('user_id', userId!)
        .lte('effective_date', toDateString())
        .order('effective_date', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!userId,
  });
}
