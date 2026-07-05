import { router } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { useActiveGoal } from '@/features/profile/hooks/useActiveGoal';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useProfile } from '@/features/profile/hooks/useProfile';
import { useActiveProgram } from '@/features/workouts/hooks/useActiveProgram';
import { useGenerateProgram } from '@/features/workouts/hooks/useGenerateProgram';
import { useStartWorkout } from '@/features/workouts/hooks/useStartWorkout';

export default function Workouts() {
  const { data: profile } = useProfile();
  const { data: goal } = useActiveGoal();
  const { data: preferences } = usePreferences();
  const { data: program, isLoading: isProgramLoading } = useActiveProgram();
  const generateProgram = useGenerateProgram();
  const startWorkout = useStartWorkout();

  const canGenerate = !!profile && !!goal && !!preferences;

  if (isProgramLoading) {
    return (
      <Screen scroll={false}>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      </Screen>
    );
  }

  if (!program) {
    return (
      <Screen scroll={false}>
        <EmptyState
          icon="barbell-outline"
          title="Let's build your plan"
          description="Jack will put together a training split based on your goal, experience, and equipment."
          actionLabel={generateProgram.isPending ? 'Building your plan…' : 'Generate my plan'}
          onAction={() => {
            if (!canGenerate || generateProgram.isPending) return;
            generateProgram.mutate({
              experienceLevel: profile.experience_level,
              goalType: goal.goal_type,
              workoutsPerWeek: goal.workouts_per_week,
              equipmentAccess: preferences.equipment_access,
            });
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <View className="mb-6 flex-row items-center justify-between">
        <Text className="font-bold text-3xl text-ink dark:text-ink-dark">{program.name}</Text>
        <Button label="History" variant="ghost" onPress={() => router.push('/(app)/workout/history')} />
      </View>

      {program.workout_days.map((day) => (
        <Card key={day.id} className="mb-4">
          <Text className="font-semibold text-lg text-ink dark:text-ink-dark">{day.name}</Text>
          <Text className="mb-4 text-ink-muted dark:text-ink-muted-dark">
            {day.workout_day_exercises.length} exercises ·{' '}
            {[...new Set(day.workout_day_exercises.map((item) => item.exercises.primary_muscle_group))].join(
              ', '
            )}
          </Text>
          <Button
            label="Start workout"
            disabled={startWorkout.isPending}
            onPress={() => {
              startWorkout.mutate(day.id, {
                onSuccess: (log) => router.push(`/(app)/workout/${log.id}`),
              });
            }}
          />
        </Card>
      ))}
    </Screen>
  );
}
