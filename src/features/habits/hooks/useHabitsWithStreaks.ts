import { useQuery } from '@tanstack/react-query';

import { calculateDailyStreak, calculateWeeklyStreak, countLogsThisWeek } from '@/features/habits/streaks';
import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';
import type { Database } from '@/types/database.types';
import { toDateString } from '@/utils/date';

const LOOKBACK_DAYS = 90;

export type HabitWithStreak = Database['public']['Tables']['habits']['Row'] & {
  streak: number;
  doneToday: boolean;
  todayLogId?: string;
  logsThisWeek: number;
};

export function useHabitsWithStreaks() {
  const userId = useSessionStore((state) => state.session?.user.id);

  return useQuery({
    queryKey: ['habits-with-streaks', userId],
    queryFn: async () => {
      const { data: habits, error: habitsError } = await supabase
        .from('habits')
        .select('*')
        .eq('user_id', userId!)
        .eq('is_active', true)
        .order('created_at', { ascending: true });
      if (habitsError) throw habitsError;
      if (!habits || habits.length === 0) return [];

      const since = new Date();
      since.setDate(since.getDate() - LOOKBACK_DAYS);

      const { data: logs, error: logsError } = await supabase
        .from('habit_logs')
        .select('*')
        .in(
          'habit_id',
          habits.map((habit) => habit.id)
        )
        .gte('logged_date', toDateString(since));
      if (logsError) throw logsError;

      const today = toDateString();

      return habits.map((habit) => {
        const habitLogs = (logs ?? []).filter((log) => log.habit_id === habit.id);
        const loggedDates = new Set(habitLogs.map((log) => log.logged_date));
        const streak =
          habit.frequency === 'daily'
            ? calculateDailyStreak(loggedDates)
            : calculateWeeklyStreak(loggedDates);

        return {
          ...habit,
          streak,
          doneToday: loggedDates.has(today),
          todayLogId: habitLogs.find((log) => log.logged_date === today)?.id,
          logsThisWeek: countLogsThisWeek(loggedDates),
        };
      });
    },
    enabled: !!userId,
  });
}
