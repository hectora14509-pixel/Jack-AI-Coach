import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { Stepper } from '@/components/ui/Stepper';
import { RestTimer } from '@/features/workouts/components/RestTimer';
import { useCompleteWorkout } from '@/features/workouts/hooks/useCompleteWorkout';
import { useLogSet } from '@/features/workouts/hooks/useLogSet';
import { useWorkoutSession } from '@/features/workouts/hooks/useWorkoutSession';
import { computeSessionProgress } from '@/features/workouts/sessionProgress';

const EFFORT_OPTIONS = [
  { value: 2, label: 'Easy' },
  { value: 4, label: 'Moderate' },
  { value: 6, label: 'Challenging' },
  { value: 8, label: 'Hard' },
  { value: 10, label: 'Max effort' },
];

export default function WorkoutPlayer() {
  const { logId } = useLocalSearchParams<{ logId: string }>();
  const { data, isLoading } = useWorkoutSession(logId ?? '');
  const logSet = useLogSet(logId ?? '');
  const completeWorkout = useCompleteWorkout(logId ?? '');

  const dayExercises = data?.dayExercises ?? [];
  const loggedSets = data?.loggedSets ?? [];
  const progress = computeSessionProgress(dayExercises, loggedSets);
  const currentDayExercise = dayExercises[progress.exerciseIndex];

  const [reps, setReps] = useState(10);
  const [weight, setWeight] = useState(0);
  const [isResting, setIsResting] = useState(false);
  const [restSeconds, setRestSeconds] = useState(60);
  const [effort, setEffort] = useState<number | null>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);

  useEffect(() => {
    if (currentDayExercise) {
      const midpoint = Math.round(
        ((currentDayExercise.target_reps_min ?? 10) + (currentDayExercise.target_reps_max ?? 10)) / 2
      );
      setReps(midpoint);
      setWeight(currentDayExercise.target_weight_kg ?? 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress.exerciseIndex, progress.setNumber]);

  if (!logId || isLoading || !data) {
    return (
      <Screen scroll={false}>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      </Screen>
    );
  }

  if (data.log.status !== 'in_progress') {
    return (
      <Screen>
        <Text className="mb-4 text-lg text-ink dark:text-ink-dark">
          This workout has already been {data.log.status}.
        </Text>
        <Button label="Back to workouts" onPress={() => router.replace('/(app)/(tabs)/workouts')} />
      </Screen>
    );
  }

  const handleLogSet = () => {
    if (!currentDayExercise) return;
    const restForThisExercise = currentDayExercise.rest_seconds;

    logSet.mutate(
      {
        exerciseId: currentDayExercise.exercise_id,
        setIndex: progress.setNumber,
        repsCompleted: reps,
        weightKg: weight > 0 ? weight : undefined,
      },
      {
        onSuccess: () => {
          if (restForThisExercise > 0) {
            setRestSeconds(restForThisExercise);
            setIsResting(true);
          }
        },
      }
    );
  };

  const handleFinish = () => {
    completeWorkout.mutate(
      { status: 'completed', perceivedEffort: effort ?? undefined },
      { onSuccess: () => router.replace('/(app)/(tabs)/workouts') }
    );
  };

  const handleEndEarly = () => {
    completeWorkout.mutate(
      { status: 'skipped' },
      { onSuccess: () => router.replace('/(app)/(tabs)/workouts') }
    );
  };

  if (isResting) {
    return (
      <Screen scroll={false}>
        <View className="flex-1 items-center justify-center px-6">
          <RestTimer
            seconds={restSeconds}
            onComplete={() => setIsResting(false)}
            onSkip={() => setIsResting(false)}
          />
        </View>
      </Screen>
    );
  }

  if (progress.done || !currentDayExercise) {
    return (
      <Screen>
        <Text className="mb-1 font-bold text-3xl text-ink dark:text-ink-dark">Nice work</Text>
        <Text className="mb-8 text-base text-ink-muted dark:text-ink-muted-dark">
          How did that workout feel?
        </Text>
        <View className="mb-8 gap-2">
          {EFFORT_OPTIONS.map((option) => (
            <Pressable
              key={option.value}
              onPress={() => setEffort(option.value)}
              className={`rounded-2xl border px-4 py-3 ${
                effort === option.value
                  ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/30'
                  : 'border-border dark:border-border-dark'
              }`}
            >
              <Text
                className={`font-medium text-base ${
                  effort === option.value
                    ? 'text-brand-700 dark:text-brand-300'
                    : 'text-ink dark:text-ink-dark'
                }`}
              >
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>
        <Button
          label="Finish workout"
          size="lg"
          onPress={handleFinish}
          disabled={completeWorkout.isPending}
        />
      </Screen>
    );
  }

  const exercise = currentDayExercise.exercises;

  return (
    <Screen scroll={false}>
      <View className="mb-6 flex-row items-center justify-between">
        <Text className="text-ink-muted dark:text-ink-muted-dark">
          Exercise {progress.exerciseIndex + 1} of {dayExercises.length}
        </Text>
        <Button label="End" variant="ghost" onPress={() => setConfirmEnd(true)} />
      </View>

      <View className="flex-1 items-center justify-center">
        <Text className="mb-1 text-center font-bold text-3xl text-ink dark:text-ink-dark">
          {exercise.name}
        </Text>
        <Text className="mb-8 text-center text-ink-muted dark:text-ink-muted-dark">
          Set {progress.setNumber} of {currentDayExercise.target_sets} · target{' '}
          {currentDayExercise.target_reps_min}-{currentDayExercise.target_reps_max} reps
        </Text>

        <View className="flex-row gap-10">
          <Stepper label="Reps" value={reps} onChange={setReps} min={0} max={100} />
          <Stepper label="Weight (kg)" value={weight} onChange={setWeight} min={0} max={500} step={2.5} />
        </View>
      </View>

      <Button label="Log set" size="lg" onPress={handleLogSet} disabled={logSet.isPending} />

      <Sheet visible={confirmEnd} onClose={() => setConfirmEnd(false)}>
        <Text className="mb-1 font-bold text-xl text-ink dark:text-ink-dark">End workout early?</Text>
        <Text className="mb-6 text-base text-ink-muted dark:text-ink-muted-dark">
          Your logged sets will be saved, but this session will be marked as skipped.
        </Text>
        <Button label="End workout" onPress={handleEndEarly} disabled={completeWorkout.isPending} />
        <View className="mt-3">
          <Button label="Keep going" variant="ghost" onPress={() => setConfirmEnd(false)} />
        </View>
      </Sheet>
    </Screen>
  );
}
