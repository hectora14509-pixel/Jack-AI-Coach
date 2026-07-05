import { Text, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { useWeeklyWorkoutCount } from '@/features/dashboard/hooks/useWeeklyWorkoutCount';
import { useLatestCoachingSignals } from '@/features/insights/hooks/useLatestCoachingSignals';
import { useRecentAdaptations } from '@/features/insights/hooks/useRecentAdaptations';
import { useProfile } from '@/features/profile/hooks/useProfile';
import { getTimeOfDayGreeting } from '@/utils/date';

const TREND_LABELS: Record<string, string> = {
  improving: 'Trending up',
  plateau: 'Holding steady',
  regressing: 'Trending down',
};

const CHURN_LABELS: Record<string, string> = {
  low: 'On track',
  medium: 'Slipping a bit',
  high: 'Needs attention',
};

export default function Dashboard() {
  const { data: profile } = useProfile();
  const { data: weeklyCount, isLoading } = useWeeklyWorkoutCount();
  const { data: signals } = useLatestCoachingSignals();
  const { data: adaptations } = useRecentAdaptations(1);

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

      {signals ? (
        <Card>
          <Text className="mb-3 font-semibold text-lg text-ink dark:text-ink-dark">Insights</Text>

          <View className="mb-2 flex-row justify-between">
            <Text className="text-ink-muted dark:text-ink-muted-dark">Adherence this week</Text>
            <Text className="font-medium text-ink dark:text-ink-dark">
              {signals.adherence_pct != null ? `${signals.adherence_pct}%` : '—'}
            </Text>
          </View>

          <View className="mb-2 flex-row justify-between">
            <Text className="text-ink-muted dark:text-ink-muted-dark">Performance</Text>
            <Text className="font-medium text-ink dark:text-ink-dark">
              {signals.performance_trend ? TREND_LABELS[signals.performance_trend] : 'Not enough data yet'}
            </Text>
          </View>

          <View className="flex-row justify-between">
            <Text className="text-ink-muted dark:text-ink-muted-dark">Status</Text>
            <Text className="font-medium text-ink dark:text-ink-dark">
              {CHURN_LABELS[signals.churn_risk] ?? 'On track'}
            </Text>
          </View>

          {adaptations && adaptations.length > 0 ? (
            <View className="mt-4 border-t border-border pt-3 dark:border-border-dark">
              <Text className="mb-1 text-ink-muted text-xs dark:text-ink-muted-dark">Jack recently</Text>
              <Text className="text-ink dark:text-ink-dark">{adaptations[0]!.description}</Text>
            </View>
          ) : null}
        </Card>
      ) : (
        <Card>
          <Text className="mb-1 font-semibold text-lg text-ink dark:text-ink-dark">
            Jack is learning your patterns
          </Text>
          <Text className="text-ink-muted dark:text-ink-muted-dark">
            Insights will show up here once there&apos;s enough activity for Jack&apos;s personalization
            engine to work with.
          </Text>
        </Card>
      )}
    </Screen>
  );
}
