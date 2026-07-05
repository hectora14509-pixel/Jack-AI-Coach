import { useMutation, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';
import type { Database } from '@/types/database.types';
import { startOfDay, startOfNextDay } from '@/utils/date';

type MealType = Database['public']['Tables']['meal_logs']['Row']['meal_type'];

export interface AddFoodToMealInput {
  mealType: MealType;
  foodItemId: string;
  quantity: number;
}

export function useAddFoodToMeal() {
  const userId = useSessionStore((state) => state.session?.user.id);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: AddFoodToMealInput) => {
      const { data: existingMealLog, error: findError } = await supabase
        .from('meal_logs')
        .select('id')
        .eq('user_id', userId!)
        .eq('meal_type', input.mealType)
        .gte('logged_at', startOfDay().toISOString())
        .lt('logged_at', startOfNextDay().toISOString())
        .limit(1)
        .maybeSingle();
      if (findError) throw findError;

      let mealLogId = existingMealLog?.id;
      if (!mealLogId) {
        const { data: newMealLog, error: createError } = await supabase
          .from('meal_logs')
          .insert({ user_id: userId!, meal_type: input.mealType })
          .select('id')
          .single();
        if (createError) throw createError;
        mealLogId = newMealLog.id;
      }

      const { error: itemError } = await supabase.from('meal_log_items').insert({
        meal_log_id: mealLogId,
        food_item_id: input.foodItemId,
        quantity: input.quantity,
      });
      if (itemError) throw itemError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['today-meal-logs', userId] });
    },
  });
}
