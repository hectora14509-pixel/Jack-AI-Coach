import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import type { HabitWithStreak } from '@/features/habits/hooks/useHabitsWithStreaks';

export interface HabitRowProps {
  habit: HabitWithStreak;
  onToggle: () => void;
  onArchive: () => void;
  isToggling?: boolean;
}

export function HabitRow({ habit, onToggle, onArchive, isToggling }: HabitRowProps) {
  const [showMenu, setShowMenu] = useState(false);

  const subtitle =
    habit.frequency === 'weekly'
      ? `${habit.logsThisWeek}/${habit.target_per_period} this week`
      : habit.streak > 0
        ? `${habit.streak} day streak`
        : 'No streak yet';

  return (
    <>
      <View className="flex-row items-center border-b border-border py-3 dark:border-border-dark">
        <Pressable
          onPress={onToggle}
          disabled={isToggling}
          className={`mr-3 h-8 w-8 items-center justify-center rounded-full border-2 ${
            habit.doneToday ? 'border-success-500 bg-success-500' : 'border-border dark:border-border-dark'
          }`}
        >
          {habit.doneToday ? <Ionicons name="checkmark" size={18} color="white" /> : null}
        </Pressable>

        <View className="flex-1">
          <Text className="font-medium text-ink dark:text-ink-dark">{habit.name}</Text>
          <Text className="text-ink-muted text-xs dark:text-ink-muted-dark">{subtitle}</Text>
        </View>

        {habit.streak > 0 ? (
          <View className="mr-2 flex-row items-center gap-1">
            <Ionicons name="flame" size={16} color="#F59E0B" />
            <Text className="font-semibold text-ink dark:text-ink-dark">{habit.streak}</Text>
          </View>
        ) : null}

        <Pressable onPress={() => setShowMenu(true)} hitSlop={8}>
          <Ionicons name="ellipsis-horizontal" size={18} color="#9CA3AF" />
        </Pressable>
      </View>

      <Sheet visible={showMenu} onClose={() => setShowMenu(false)}>
        <Text className="mb-6 font-bold text-xl text-ink dark:text-ink-dark">{habit.name}</Text>
        <Button
          label="Archive habit"
          variant="secondary"
          onPress={() => {
            setShowMenu(false);
            onArchive();
          }}
        />
        <View className="mt-3">
          <Button label="Cancel" variant="ghost" onPress={() => setShowMenu(false)} />
        </View>
      </Sheet>
    </>
  );
}
