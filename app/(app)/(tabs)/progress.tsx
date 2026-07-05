import { Link, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { LineChart } from '@/components/ui/LineChart';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { Stepper } from '@/components/ui/Stepper';
import { HabitRow } from '@/features/habits/components/HabitRow';
import { useArchiveHabit } from '@/features/habits/hooks/useArchiveHabit';
import { useHabitsWithStreaks } from '@/features/habits/hooks/useHabitsWithStreaks';
import { useToggleHabitToday } from '@/features/habits/hooks/useToggleHabitToday';
import { CheckInSheet } from '@/features/progress/components/CheckInSheet';
import { useLatestWeight } from '@/features/progress/hooks/useLatestWeight';
import { useLogWeight } from '@/features/progress/hooks/useLogWeight';
import { useTodayCheckIn } from '@/features/progress/hooks/useTodayCheckIn';
import { useWeightHistory } from '@/features/progress/hooks/useWeightHistory';

export default function Progress() {
  const { data: checkIn } = useTodayCheckIn();
  const { data: latestWeight } = useLatestWeight();
  const { data: weightHistory } = useWeightHistory();
  const { data: habits, isLoading: isHabitsLoading } = useHabitsWithStreaks();
  const logWeight = useLogWeight();
  const toggleHabit = useToggleHabitToday();
  const archiveHabit = useArchiveHabit();

  const [checkInVisible, setCheckInVisible] = useState(false);
  const [weightSheetVisible, setWeightSheetVisible] = useState(false);
  const [weightInput, setWeightInput] = useState(70);

  useEffect(() => {
    if (weightSheetVisible) {
      setWeightInput(latestWeight?.weight_kg ?? 70);
    }
  }, [weightSheetVisible, latestWeight]);

  return (
    <Screen>
      <Text className="mb-6 font-bold text-3xl text-ink dark:text-ink-dark">Progress</Text>

      <Card className="mb-4">
        <View className="flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text className="font-semibold text-lg text-ink dark:text-ink-dark">Daily check-in</Text>
            <Text className="text-ink-muted dark:text-ink-muted-dark">
              {checkIn
                ? `Mood ${checkIn.mood} · Energy ${checkIn.energy} · Motivation ${checkIn.motivation}`
                : 'How are you feeling today?'}
            </Text>
          </View>
          <Button
            label={checkIn ? 'Edit' : 'Check in'}
            variant="ghost"
            onPress={() => setCheckInVisible(true)}
          />
        </View>
      </Card>

      <Card className="mb-4">
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="font-semibold text-lg text-ink dark:text-ink-dark">Weight</Text>
          <Button label="Log weight" variant="ghost" onPress={() => setWeightSheetVisible(true)} />
        </View>
        {latestWeight ? (
          <Text className="mb-2 font-bold text-2xl text-ink dark:text-ink-dark">
            {latestWeight.weight_kg} kg
          </Text>
        ) : null}
        <LineChart
          data={(weightHistory ?? []).map((entry) => ({
            date: new Date(entry.logged_at),
            value: entry.weight_kg,
          }))}
        />
        <View className="mt-3">
          <Link href="/(app)/progress/measurements" className="text-center text-brand-600">
            Log body measurements
          </Link>
        </View>
      </Card>

      <Card>
        <View className="mb-2 flex-row items-center justify-between">
          <Text className="font-semibold text-lg text-ink dark:text-ink-dark">Habits</Text>
          <Button label="Add" variant="ghost" onPress={() => router.push('/(app)/progress/new-habit')} />
        </View>
        {isHabitsLoading ? (
          <ActivityIndicator />
        ) : !habits?.length ? (
          <Text className="text-ink-muted dark:text-ink-muted-dark">
            No habits yet. Add one to start building streaks.
          </Text>
        ) : (
          habits.map((habit) => (
            <HabitRow
              key={habit.id}
              habit={habit}
              isToggling={toggleHabit.isPending}
              onToggle={() => toggleHabit.mutate({ habitId: habit.id, isDone: habit.doneToday })}
              onArchive={() => archiveHabit.mutate(habit.id)}
            />
          ))
        )}
      </Card>

      <CheckInSheet visible={checkInVisible} onClose={() => setCheckInVisible(false)} existing={checkIn} />

      <Sheet visible={weightSheetVisible} onClose={() => setWeightSheetVisible(false)}>
        <Text className="mb-6 font-bold text-xl text-ink dark:text-ink-dark">Log your weight</Text>
        <View className="mb-6 items-center">
          <Stepper value={weightInput} onChange={setWeightInput} min={30} max={300} step={0.5} />
        </View>
        <Button
          label="Save"
          onPress={() => logWeight.mutate(weightInput, { onSuccess: () => setWeightSheetVisible(false) })}
          disabled={logWeight.isPending}
        />
      </Sheet>
    </Screen>
  );
}
