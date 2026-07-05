import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { ChallengeCard } from '@/features/growth/components/ChallengeCard';
import { useMyChallenges } from '@/features/growth/hooks/useMyChallenges';
import { usePublicChallenges } from '@/features/growth/hooks/usePublicChallenges';

export default function Challenges() {
  const { data: myChallenges, isLoading: isMyChallengesLoading } = useMyChallenges();
  const { data: publicChallenges, isLoading: isPublicLoading } = usePublicChallenges();

  const myChallengeIds = new Set((myChallenges ?? []).map((challenge) => challenge.id));
  const discoverChallenges = (publicChallenges ?? []).filter(
    (challenge) => !myChallengeIds.has(challenge.id)
  );

  return (
    <Screen scroll={false}>
      <View className="mb-6 flex-row items-center justify-between">
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color="#4F46E5" />
        </Pressable>
        <Pressable onPress={() => router.push('/(app)/growth/challenges/new')} hitSlop={8}>
          <Ionicons name="add-circle-outline" size={26} color="#4F46E5" />
        </Pressable>
      </View>

      <Text className="mb-6 font-bold text-3xl text-ink dark:text-ink-dark">Challenges</Text>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="pb-6">
        <Text className="mb-3 font-semibold text-lg text-ink dark:text-ink-dark">Your challenges</Text>
        {isMyChallengesLoading ? (
          <ActivityIndicator />
        ) : !myChallenges || myChallenges.length === 0 ? (
          <EmptyState
            icon="flag-outline"
            title="No challenges yet"
            description="Join a public challenge below or create your own."
          />
        ) : (
          myChallenges.map((challenge) => (
            <ChallengeCard
              key={challenge.id}
              challenge={challenge}
              onPress={() => router.push(`/(app)/growth/challenges/${challenge.id}`)}
            />
          ))
        )}

        <Text className="mb-3 mt-6 font-semibold text-lg text-ink dark:text-ink-dark">Discover</Text>
        {isPublicLoading ? (
          <ActivityIndicator />
        ) : discoverChallenges.length === 0 ? (
          <Text className="text-ink-muted dark:text-ink-muted-dark">No public challenges right now.</Text>
        ) : (
          discoverChallenges.map((challenge) => (
            <ChallengeCard
              key={challenge.id}
              challenge={challenge}
              onPress={() => router.push(`/(app)/growth/challenges/${challenge.id}`)}
            />
          ))
        )}
      </ScrollView>
    </Screen>
  );
}
