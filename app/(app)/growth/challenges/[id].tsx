import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, Share, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { useChallenge } from '@/features/growth/hooks/useChallenge';
import { useChallengeProgress } from '@/features/growth/hooks/useChallengeProgress';
import { useJoinChallenge } from '@/features/growth/hooks/useJoinChallenge';
import { useMarkChallengeComplete } from '@/features/growth/hooks/useMarkChallengeComplete';
import { challengeTypeLabels } from '@/features/growth/growth.schemas';

export default function ChallengeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isLoading } = useChallenge(id);
  const joinChallenge = useJoinChallenge(id ?? '');
  const markComplete = useMarkChallengeComplete(id ?? '');
  const progress = useChallengeProgress(data?.challenge);

  const handleInvite = async () => {
    if (!data?.challenge) return;
    await Share.share({
      message: `Join my "${data.challenge.name}" challenge on Jack AI Coach!`,
    });
  };

  if (isLoading || !data?.challenge) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      </Screen>
    );
  }

  const { challenge, participantCount, ownParticipation } = data;

  return (
    <Screen>
      <View className="mb-6 flex-row items-center justify-between">
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color="#4F46E5" />
        </Pressable>
        <Pressable onPress={handleInvite} hitSlop={8}>
          <Ionicons name="share-outline" size={22} color="#4F46E5" />
        </Pressable>
      </View>

      <Text className="mb-1 font-bold text-3xl text-ink dark:text-ink-dark">{challenge.name}</Text>
      {challenge.description ? (
        <Text className="mb-4 text-base text-ink-muted dark:text-ink-muted-dark">
          {challenge.description}
        </Text>
      ) : null}

      <Card className="mb-4">
        <View className="flex-row justify-between py-1">
          <Text className="text-ink-muted dark:text-ink-muted-dark">Type</Text>
          <Text className="font-medium text-ink dark:text-ink-dark">
            {challengeTypeLabels[challenge.challenge_type]}
          </Text>
        </View>
        <View className="flex-row justify-between py-1">
          <Text className="text-ink-muted dark:text-ink-muted-dark">Dates</Text>
          <Text className="font-medium text-ink dark:text-ink-dark">
            {new Date(challenge.start_date).toLocaleDateString()} –{' '}
            {new Date(challenge.end_date).toLocaleDateString()}
          </Text>
        </View>
        <View className="flex-row justify-between py-1">
          <Text className="text-ink-muted dark:text-ink-muted-dark">Participants</Text>
          <Text className="font-medium text-ink dark:text-ink-dark">{participantCount}</Text>
        </View>
      </Card>

      {ownParticipation ? (
        <Card className="mb-4">
          <Text className="mb-2 font-semibold text-lg text-ink dark:text-ink-dark">Your progress</Text>
          {progress.isLoading ? (
            <ActivityIndicator />
          ) : progress.kind === 'custom' ? (
            <Text className="text-ink-muted dark:text-ink-muted-dark">{progress.label}</Text>
          ) : (
            <Text className="font-bold text-3xl text-brand-600">
              {progress.value}{' '}
              <Text className="text-base text-ink-muted dark:text-ink-muted-dark">{progress.label}</Text>
            </Text>
          )}

          {challenge.challenge_type === 'custom' && ownParticipation.status !== 'completed' ? (
            <View className="mt-3">
              <Button
                label={markComplete.isPending ? 'Saving…' : 'Mark as complete'}
                variant="secondary"
                onPress={() => markComplete.mutate()}
                disabled={markComplete.isPending}
              />
            </View>
          ) : null}

          {ownParticipation.status === 'completed' ? (
            <Text className="mt-2 font-semibold text-success-600">Completed 🎉</Text>
          ) : null}
        </Card>
      ) : (
        <Button
          label={joinChallenge.isPending ? 'Joining…' : 'Join challenge'}
          size="lg"
          onPress={() => joinChallenge.mutate()}
          disabled={joinChallenge.isPending}
        />
      )}
    </Screen>
  );
}
