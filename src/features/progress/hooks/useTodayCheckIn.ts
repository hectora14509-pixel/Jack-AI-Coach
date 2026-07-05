import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';
import { toDateString } from '@/utils/date';

export function useTodayCheckIn() {
  const userId = useSessionStore((state) => state.session?.user.id);

  return useQuery({
    queryKey: ['today-checkin', userId, toDateString()],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('daily_check_ins')
        .select('*')
        .eq('user_id', userId!)
        .eq('check_in_date', toDateString())
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!userId,
  });
}
