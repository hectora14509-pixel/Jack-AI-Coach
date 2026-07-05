import { useMutation, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';

export function useRemoveMealLogItem() {
  const userId = useSessionStore((state) => state.session?.user.id);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (mealLogItemId: string) => {
      const { error } = await supabase.from('meal_log_items').delete().eq('id', mealLogItemId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['today-meal-logs', userId] });
    },
  });
}
