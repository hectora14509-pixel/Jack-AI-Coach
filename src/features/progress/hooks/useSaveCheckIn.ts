import { useMutation, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';
import { toDateString } from '@/utils/date';

export interface SaveCheckInInput {
  mood: number;
  energy: number;
  motivation: number;
  sleepHours?: number;
  sleepQuality?: number;
}

export function useSaveCheckIn() {
  const userId = useSessionStore((state) => state.session?.user.id);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: SaveCheckInInput) => {
      const { data, error } = await supabase
        .from('daily_check_ins')
        .upsert(
          {
            user_id: userId!,
            check_in_date: toDateString(),
            mood: input.mood,
            energy: input.energy,
            motivation: input.motivation,
            sleep_hours: input.sleepHours,
            sleep_quality: input.sleepQuality,
          },
          { onConflict: 'user_id,check_in_date' }
        )
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['today-checkin', userId] });
    },
  });
}
