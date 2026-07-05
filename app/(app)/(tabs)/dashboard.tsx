import { Text } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { useWeeklyWorkoutCount } from '@/features/dashboard/hooks/useWeeklyWorkoutCount';
import { useProfile } from '@/features/profile/hooks/useProfile';
import { getTimeOfDayGreeting } from '@/utils/date';

export default function Dashboard() {
  const { data: profile } = useProfile();
  const { data: weeklyCount, isLoading } = useWeeklyWorkoutCount();

  const firstName = profile?.full_name?.split(' ')[0] ?? 'there';

  return (
    <Screen>
      <Text className="mb-1 font-bold text-3xl text-ink dark:text-ink-dark">
        {getTimeOfDayGreeting()}, {firstName}
      </Text>
      <Text className="mb-6 text-base text-ink-muted dark:text-ink-muted-dark">
        Here&apos;s where things stand today.
      </Text>

      <Card className="mb-4">
        <Text className="mb-1 text-sm text-ink-muted dark:text-ink-muted-dark">This week</Text>
        <Text className="font-bold text-3xl text-ink dark:text-ink-dark">
          {isLoading ? '—' : weeklyCount}
        </Text>
        <Text className="text-ink-muted dark:text-ink-muted-dark">
          {weeklyCount === 1 ? 'workout completed' : 'workouts completed'}
        </Text>
      </Card>

      <Card>
        <Text className="mb-1 font-semibold text-lg text-ink dark:text-ink-dark">Jack is getting ready</Text>
        <Text className="text-ink-muted dark:text-ink-muted-dark">
          Your AI coach will start guiding your workouts, nutrition, and daily check-ins soon.
        </Text>
      </Card>
    </Screen>
  );
}
