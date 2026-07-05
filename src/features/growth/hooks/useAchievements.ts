import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';
import type { Database } from '@/types/database.types';

export type AchievementWithStatus = Database['public']['Tables']['achievements']['Row'] & {
  unlockedAt: string | null;
};

export function useAchievements() {
  const userId = useSessionStore((state) => state.session?.user.id);

  return useQuery({
    queryKey: ['achievements', userId],
    queryFn: async (): Promise<AchievementWithStatus[]> => {
      const [catalogResult, unlockedResult] = await Promise.all([
        supabase.from('achievements').select('*').order('category', { ascending: true }),
        supabase.from('user_achievements').select('achievement_id, unlocked_at').eq('user_id', userId!),
      ]);
      if (catalogResult.error) throw catalogResult.error;
      if (unlockedResult.error) throw unlockedResult.error;

      const unlockedAtByAchievement = new Map(
        (unlockedResult.data ?? []).map((row) => [row.achievement_id, row.unlocked_at])
      );

      return (catalogResult.data ?? []).map((achievement) => ({
        ...achievement,
        unlockedAt: unlockedAtByAchievement.get(achievement.id) ?? null,
      }));
    },
    enabled: !!userId,
  });
}
