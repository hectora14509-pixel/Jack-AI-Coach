import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  calculateNutritionTargets,
  type CalculateTargetsInput,
} from '@/services/nutrition/targetsCalculator';
import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';
import { toDateString } from '@/utils/date';

export function useGenerateNutritionTargets() {
  const userId = useSessionStore((state) => state.session?.user.id);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CalculateTargetsInput) => {
      const calculated = calculateNutritionTargets(input);

      const { data, error } = await supabase
        .from('nutrition_targets')
        .upsert(
          {
            user_id: userId!,
            effective_date: toDateString(),
            calories_target: calculated.caloriesTarget,
            protein_target_g: calculated.proteinTargetG,
            carbs_target_g: calculated.carbsTargetG,
            fat_target_g: calculated.fatTargetG,
            source: 'ai_calculated',
          },
          { onConflict: 'user_id,effective_date' }
        )
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nutrition-targets', userId] });
    },
  });
}
