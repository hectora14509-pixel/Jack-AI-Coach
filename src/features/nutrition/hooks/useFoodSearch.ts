import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';

export function useFoodSearch(query: string) {
  const trimmed = query.trim();

  return useQuery({
    queryKey: ['food-search', trimmed],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('food_items')
        .select('*')
        .ilike('name', `%${trimmed}%`)
        .order('name')
        .limit(30);
      if (error) throw error;
      return data ?? [];
    },
    enabled: trimmed.length > 1,
  });
}
