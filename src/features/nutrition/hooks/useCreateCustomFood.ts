import { useMutation, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';

export interface CreateCustomFoodInput {
  name: string;
  servingSizeQty: number;
  servingSizeUnit: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export function useCreateCustomFood() {
  const userId = useSessionStore((state) => state.session?.user.id);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateCustomFoodInput) => {
      const { data, error } = await supabase
        .from('food_items')
        .insert({
          name: input.name,
          serving_size_qty: input.servingSizeQty,
          serving_size_unit: input.servingSizeUnit,
          calories: input.calories,
          protein_g: input.proteinG,
          carbs_g: input.carbsG,
          fat_g: input.fatG,
          is_custom: true,
          created_by: userId!,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['food-search'] });
    },
  });
}
