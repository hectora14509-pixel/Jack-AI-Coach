import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';
import { startOfDay, startOfNextDay, toDateString } from '@/utils/date';

export function useTodayMealLogs() {
  const userId = useSessionStore((state) => state.session?.user.id);

  return useQuery({
    queryKey: ['today-meal-logs', userId, toDateString()],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('meal_logs')
        .select('*, meal_log_items (*, food_items (*))')
        .eq('user_id', userId!)
        .gte('logged_at', startOfDay().toISOString())
        .lt('logged_at', startOfNextDay().toISOString())
        .order('logged_at', { ascending: true });
      if (error) throw error;

      const mealLogs = data ?? [];
      const totals = mealLogs.reduce(
        (acc, mealLog) => {
          for (const item of mealLog.meal_log_items) {
            const food = item.food_items;
            acc.calories += food.calories * item.quantity;
            acc.protein += food.protein_g * item.quantity;
            acc.carbs += food.carbs_g * item.quantity;
            acc.fat += food.fat_g * item.quantity;
          }
          return acc;
        },
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      );

      return { mealLogs, totals };
    },
    enabled: !!userId,
  });
}
