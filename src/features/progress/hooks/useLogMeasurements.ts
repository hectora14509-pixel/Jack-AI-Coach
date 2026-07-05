import { useMutation, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';

export interface LogMeasurementsInput {
  chestCm?: number;
  waistCm?: number;
  hipsCm?: number;
  armCm?: number;
  thighCm?: number;
}

export function useLogMeasurements() {
  const userId = useSessionStore((state) => state.session?.user.id);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: LogMeasurementsInput) => {
      const { data, error } = await supabase
        .from('body_measurements')
        .insert({
          user_id: userId!,
          chest_cm: input.chestCm,
          waist_cm: input.waistCm,
          hips_cm: input.hipsCm,
          arm_cm: input.armCm,
          thigh_cm: input.thighCm,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['latest-measurements', userId] });
    },
  });
}
