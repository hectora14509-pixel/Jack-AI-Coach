import { useMutation, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';
import type { Database } from '@/types/database.types';

type Frequency = Database['public']['Tables']['habits']['Row']['frequency'];

export interface CreateHabitInput {
  name: string;
  icon?: string;
  frequency: Frequency;
  targetPerPeriod: number;
}

export function useCreateHabit() {
  const userId = useSessionStore((state) => state.session?.user.id);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateHabitInput) => {
      const { error } = await supabase.from('habits').insert({
        user_id: userId!,
        name: input.name,
        icon: input.icon,
        frequency: input.frequency,
        target_per_period: input.targetPerPeriod,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['habits-with-streaks', userId] });
    },
  });
}
