import { useMemo } from 'react';

import { useHabitsWithStreaks } from '@/features/habits/hooks/useHabitsWithStreaks';
import { useWeightHistory } from '@/features/progress/hooks/useWeightHistory';
import { useWorkoutHistory } from '@/features/workouts/hooks/useWorkoutHistory';
import type { Database } from '@/types/database.types';

type Challenge = Database['public']['Tables']['challenges']['Row'];

export interface ChallengeProgress {
  kind: Challenge['challenge_type'];
  label: string;
  value?: number;
  isLoading: boolean;
}

/**
 * Progress is computed live from existing workout/weight/habit data rather
 * than persisted to challenge_participants.progress — keeps this additive
 * (no writes into earlier phases' mutation flows) at the cost of only
 * reflecting the participant's own live data, not a historical snapshot.
 */
export function useChallengeProgress(challenge: Challenge | undefined | null): ChallengeProgress {
  const workoutHistory = useWorkoutHistory();
  const weightHistory = useWeightHistory(365);
  const habitsWithStreaks = useHabitsWithStreaks();

  return useMemo(() => {
    if (!challenge) {
      return { kind: 'custom', label: '', isLoading: true };
    }

    const windowEnd = `${challenge.end_date}T23:59:59`;

    if (challenge.challenge_type === 'workout_count') {
      const count = (workoutHistory.data ?? []).filter(
        (log) =>
          log.status === 'completed' && log.started_at >= challenge.start_date && log.started_at <= windowEnd
      ).length;
      return {
        kind: 'workout_count',
        label: 'Workouts completed',
        value: count,
        isLoading: workoutHistory.isLoading,
      };
    }

    if (challenge.challenge_type === 'streak') {
      const maxStreak = (habitsWithStreaks.data ?? []).reduce((max, habit) => Math.max(max, habit.streak), 0);
      return {
        kind: 'streak',
        label: 'Longest current habit streak (days)',
        value: maxStreak,
        isLoading: habitsWithStreaks.isLoading,
      };
    }

    if (challenge.challenge_type === 'weight_loss') {
      const logsInWindow = (weightHistory.data ?? []).filter(
        (log) => log.logged_at >= challenge.start_date && log.logged_at <= windowEnd
      );
      const delta =
        logsInWindow.length >= 2
          ? Math.round((logsInWindow[0]!.weight_kg - logsInWindow[logsInWindow.length - 1]!.weight_kg) * 10) /
            10
          : 0;
      return {
        kind: 'weight_loss',
        label: 'Weight lost so far (kg)',
        value: delta,
        isLoading: weightHistory.isLoading,
      };
    }

    return { kind: 'custom', label: 'Mark yourself complete when you’ve met the goal.', isLoading: false };
  }, [
    challenge,
    workoutHistory.data,
    workoutHistory.isLoading,
    weightHistory.data,
    weightHistory.isLoading,
    habitsWithStreaks.data,
    habitsWithStreaks.isLoading,
  ]);
}
