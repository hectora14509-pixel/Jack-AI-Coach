import { Pressable, Text } from 'react-native';

import { challengeTypeLabels } from '@/features/growth/growth.schemas';
import type { Database } from '@/types/database.types';

type Challenge = Database['public']['Tables']['challenges']['Row'];

export interface ChallengeCardProps {
  challenge: Challenge;
  onPress: () => void;
}

export function ChallengeCard({ challenge, onPress }: ChallengeCardProps) {
  return (
    <Pressable
      onPress={onPress}
      className="mb-3 rounded-2xl border border-border bg-surface px-4 py-4 dark:border-border-dark dark:bg-surface-dark"
    >
      <Text className="font-semibold text-base text-ink dark:text-ink-dark">{challenge.name}</Text>
      <Text className="mt-1 text-ink-muted text-sm dark:text-ink-muted-dark">
        {challengeTypeLabels[challenge.challenge_type]} ·{' '}
        {new Date(challenge.start_date).toLocaleDateString()} –{' '}
        {new Date(challenge.end_date).toLocaleDateString()}
      </Text>
    </Pressable>
  );
}
