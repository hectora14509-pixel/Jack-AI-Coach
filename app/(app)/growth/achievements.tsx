import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import type { ViewShotRef } from 'react-native-view-shot';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { AchievementBadge } from '@/features/growth/components/AchievementBadge';
import { ShareCard } from '@/features/growth/components/ShareCard';
import { type AchievementWithStatus, useAchievements } from '@/features/growth/hooks/useAchievements';
import { useShareCard } from '@/features/growth/hooks/useShareCard';

function AchievementSheetContent({ achievement }: { achievement: AchievementWithStatus }) {
  const shareCardRef = useRef<ViewShotRef>(null);
  const share = useShareCard(shareCardRef, 'achievement', achievement.id);
  const [isSharing, setIsSharing] = useState(false);

  const handleShare = async () => {
    setIsSharing(true);
    try {
      await share();
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <View className="items-center">
      <View className="mb-4 items-center">
        <ShareCard
          ref={shareCardRef}
          title={achievement.name}
          value="🏆"
          subtitle={achievement.description}
        />
      </View>
      <Button
        label={isSharing ? 'Sharing…' : 'Share this achievement'}
        onPress={handleShare}
        disabled={isSharing}
      />
    </View>
  );
}

export default function Achievements() {
  const { data: achievements, isLoading } = useAchievements();
  const [selected, setSelected] = useState<AchievementWithStatus | null>(null);

  return (
    <Screen>
      <View className="mb-6 flex-row items-center">
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color="#4F46E5" />
        </Pressable>
      </View>

      <Text className="mb-2 font-bold text-3xl text-ink dark:text-ink-dark">Achievements</Text>
      <Text className="mb-6 text-base text-ink-muted dark:text-ink-muted-dark">
        Unlocked automatically as you train, log, and build streaks with Jack.
      </Text>

      {isLoading ? (
        <ActivityIndicator />
      ) : (
        <View className="-m-2 flex-row flex-wrap">
          {(achievements ?? []).map((achievement) => (
            <AchievementBadge
              key={achievement.id}
              achievement={achievement}
              onPress={() => (achievement.unlockedAt ? setSelected(achievement) : undefined)}
            />
          ))}
        </View>
      )}

      <Sheet visible={!!selected} onClose={() => setSelected(null)}>
        {selected ? <AchievementSheetContent achievement={selected} /> : null}
      </Sheet>
    </Screen>
  );
}
