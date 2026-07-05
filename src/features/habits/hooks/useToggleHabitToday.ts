import { useMutation, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';
import { toDateString } from '@/utils/date';

export interface ToggleHabitInput {
  habitId: string;
  isDone: boolean;
}

export function useToggleHabitToday() {
  const userId = useSessionStore((state) => state.session?.user.id);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: ToggleHabitInput) => {
      if (input.isDone) {
        const { error } = await supabase
          .from('habit_logs')
          .delete()
          .eq('habit_id', input.habitId)
          .eq('logged_date', toDateString());
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('habit_logs')
          .insert({ habit_id: input.habitId, logged_date: toDateString() });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['habits-with-streaks', userId] });
    },
  });
}
