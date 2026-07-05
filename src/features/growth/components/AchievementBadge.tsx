import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text, View } from 'react-native';

import type { AchievementWithStatus } from '@/features/growth/hooks/useAchievements';

export interface AchievementBadgeProps {
  achievement: AchievementWithStatus;
  onPress: () => void;
}

export function AchievementBadge({ achievement, onPress }: AchievementBadgeProps) {
  const unlocked = Boolean(achievement.unlockedAt);

  return (
    <Pressable onPress={onPress} className="w-1/2 p-2">
      <View className="items-center gap-2 rounded-2xl border border-border bg-surface p-4 dark:border-border-dark dark:bg-surface-dark">
        <View
          className={`h-14 w-14 items-center justify-center rounded-full ${
            unlocked ? 'bg-brand-50 dark:bg-brand-900/30' : 'bg-border dark:bg-border-dark'
          }`}
        >
          <Ionicons
            name={(achievement.icon ?? 'ribbon-outline') as keyof typeof Ionicons.glyphMap}
            size={26}
            color={unlocked ? '#4F46E5' : '#9CA3AF'}
          />
        </View>
        <Text
          className={`text-center font-semibold text-sm ${
            unlocked ? 'text-ink dark:text-ink-dark' : 'text-ink-muted dark:text-ink-muted-dark'
          }`}
          numberOfLines={2}
        >
          {achievement.name}
        </Text>
      </View>
    </Pressable>
  );
}
