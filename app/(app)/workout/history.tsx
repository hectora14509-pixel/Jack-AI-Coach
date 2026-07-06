import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { useWorkoutHistory } from '@/features/workouts/hooks/useWorkoutHistory';

export default function WorkoutHistory() {
  const { data: logs, isLoading } = useWorkoutHistory();

  return (
    <Screen scroll={false}>
      <View className="mb-6 flex-row items-center gap-3">
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color="#4F46E5" />
        </Pressable>
        <Text className="font-bold text-2xl text-ink dark:text-ink-dark">History</Text>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      ) : !logs?.length ? (
        <EmptyState
          icon="time-outline"
          title="No workouts yet"
          description="Finished and skipped sessions will show up here."
        />
      ) : (
        <FlatList
          className="flex-1"
          data={logs}
          keyExtractor={(log) => log.id}
          showsVerticalScrollIndicator={false}
          renderItem={({ item: log }) => (
            <Card className="mb-3">
              <View className="flex-row items-center justify-between">
                <Text className="font-semibold text-lg text-ink dark:text-ink-dark">
                  {log.workout_days?.name ?? 'Workout'}
                </Text>
                <View
                  className={`rounded-full px-3 py-1 ${
                    log.status === 'completed' ? 'bg-success-500/15' : 'bg-ink-muted/15'
                  }`}
                >
                  <Text
                    className={`font-medium text-xs ${
                      log.status === 'completed'
                        ? 'text-success-600'
                        : 'text-ink-muted dark:text-ink-muted-dark'
                    }`}
                  >
                    {log.status === 'completed' ? 'Completed' : 'Skipped'}
                  </Text>
                </View>
              </View>
              <Text className="mt-1 text-ink-muted dark:text-ink-muted-dark">
                {new Date(log.started_at).toLocaleDateString(undefined, {
                  weekday: 'long',
                  month: 'short',
                  day: 'numeric',
                })}
              </Text>
              {log.perceived_effort ? (
                <Text className="mt-1 text-ink-muted text-sm dark:text-ink-muted-dark">
                  Effort: {log.perceived_effort}/10
                </Text>
              ) : null}
            </Card>
          )}
        />
      )}
    </Screen>
  );
}
