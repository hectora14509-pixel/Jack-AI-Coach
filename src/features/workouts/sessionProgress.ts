import type { Database } from '@/types/database.types';

type WorkoutLogSet = Database['public']['Tables']['workout_log_sets']['Row'];
type WorkoutDayExercise = Database['public']['Tables']['workout_day_exercises']['Row'];

export interface SessionProgress {
  exerciseIndex: number;
  setNumber: number;
  done: boolean;
}

/**
 * Derives "where the user is" in a workout purely from logged sets vs
 * prescribed sets, rather than tracking separate local state — so resuming
 * a session (e.g. after the app is backgrounded) always picks up correctly.
 */
export function computeSessionProgress(
  dayExercises: WorkoutDayExercise[],
  loggedSets: WorkoutLogSet[]
): SessionProgress {
  for (let index = 0; index < dayExercises.length; index += 1) {
    const dayExercise = dayExercises[index];
    if (!dayExercise) continue;
    const loggedCount = loggedSets.filter((set) => set.exercise_id === dayExercise.exercise_id).length;
    if (loggedCount < dayExercise.target_sets) {
      return { exerciseIndex: index, setNumber: loggedCount + 1, done: false };
    }
  }
  return { exerciseIndex: Math.max(0, dayExercises.length - 1), setNumber: 0, done: true };
}
