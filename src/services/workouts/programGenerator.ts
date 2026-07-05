import type { Database } from '@/types/database.types';

/**
 * Deterministic, rule-based template program generator. No AI, no network —
 * this is what stands in for a coach until Phase 6+ (Jack) and Phase 8 (the
 * Adaptive Personalization Engine) exist to take over and refine it.
 */

type Exercise = Database['public']['Tables']['exercises']['Row'];
type MuscleGroup = Exercise['primary_muscle_group'];
type Difficulty = Exercise['difficulty'];
type GoalType = Database['public']['Tables']['user_goals']['Row']['goal_type'];
type ExperienceLevel = Database['public']['Tables']['profiles']['Row']['experience_level'];

export interface GeneratedExercisePrescription {
  exerciseId: string;
  orderIndex: number;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  restSeconds: number;
}

export interface GeneratedDay {
  name: string;
  dayIndex: number;
  exercises: GeneratedExercisePrescription[];
}

export interface GeneratedProgram {
  name: string;
  days: GeneratedDay[];
}

export interface GenerateProgramInput {
  experienceLevel: ExperienceLevel;
  workoutsPerWeek: number;
  equipmentAccess: string[];
  goalType: GoalType;
  exercises: Exercise[];
}

const DIFFICULTY_ALLOWLIST: Record<ExperienceLevel, Difficulty[]> = {
  beginner: ['beginner'],
  intermediate: ['beginner', 'intermediate'],
  advanced: ['beginner', 'intermediate', 'advanced'],
};

const PRESCRIPTIONS: Record<
  GoalType,
  { sets: number; repsMin: number; repsMax: number; restSeconds: number }
> = {
  lose_weight: { sets: 3, repsMin: 12, repsMax: 15, restSeconds: 45 },
  general_health: { sets: 3, repsMin: 12, repsMax: 15, restSeconds: 45 },
  gain_muscle: { sets: 4, repsMin: 8, repsMax: 10, restSeconds: 90 },
  improve_endurance: { sets: 3, repsMin: 15, repsMax: 20, restSeconds: 30 },
  maintain: { sets: 3, repsMin: 10, repsMax: 12, restSeconds: 60 },
};

interface DayArchetype {
  name: string;
  muscleGroups: MuscleGroup[];
  exerciseCount: number;
}

const FULL_BODY: DayArchetype = {
  name: 'Full Body',
  muscleGroups: ['chest', 'back', 'legs', 'shoulders', 'core'],
  exerciseCount: 5,
};
const UPPER: DayArchetype = {
  name: 'Upper Body',
  muscleGroups: ['chest', 'back', 'shoulders', 'arms'],
  exerciseCount: 5,
};
const LOWER: DayArchetype = { name: 'Lower Body', muscleGroups: ['legs', 'core'], exerciseCount: 4 };
const PUSH: DayArchetype = { name: 'Push', muscleGroups: ['chest', 'shoulders', 'arms'], exerciseCount: 4 };
const PULL: DayArchetype = { name: 'Pull', muscleGroups: ['back', 'arms'], exerciseCount: 4 };
const LEGS: DayArchetype = { name: 'Legs', muscleGroups: ['legs', 'core'], exerciseCount: 4 };
const CORE_CARDIO: DayArchetype = {
  name: 'Core & Cardio',
  muscleGroups: ['core', 'cardio'],
  exerciseCount: 4,
};

function splitForFrequency(workoutsPerWeek: number): DayArchetype[] {
  if (workoutsPerWeek <= 2) return Array(workoutsPerWeek).fill(FULL_BODY);
  if (workoutsPerWeek === 3) return [FULL_BODY, FULL_BODY, FULL_BODY];
  if (workoutsPerWeek === 4) return [UPPER, LOWER, UPPER, LOWER];
  if (workoutsPerWeek === 5) return [PUSH, PULL, LEGS, UPPER, LOWER];
  if (workoutsPerWeek === 6) return [PUSH, PULL, LEGS, PUSH, PULL, LEGS];
  return [PUSH, PULL, LEGS, PUSH, PULL, LEGS, CORE_CARDIO];
}

function isUsable(exercise: Exercise, equipmentAccess: string[], allowedDifficulty: Difficulty[]): boolean {
  if (!allowedDifficulty.includes(exercise.difficulty)) return false;
  if (exercise.equipment.includes('bodyweight')) return true;
  return exercise.equipment.some((item) => equipmentAccess.includes(item));
}

function pickExercisesForDay(
  archetype: DayArchetype,
  usableExercises: Exercise[],
  globalUsedIds: Set<string>
): Exercise[] {
  const picked: Exercise[] = [];
  const dayUsedIds = new Set<string>();

  let groupCursor = 0;
  let guard = 0;
  const maxAttempts = archetype.exerciseCount * archetype.muscleGroups.length * 2;

  while (picked.length < archetype.exerciseCount && guard < maxAttempts) {
    const group = archetype.muscleGroups[groupCursor % archetype.muscleGroups.length];
    const freshCandidate = usableExercises.find(
      (exercise) =>
        exercise.primary_muscle_group === group &&
        !dayUsedIds.has(exercise.id) &&
        !globalUsedIds.has(exercise.id)
    );
    const candidate =
      freshCandidate ??
      usableExercises.find(
        (exercise) => exercise.primary_muscle_group === group && !dayUsedIds.has(exercise.id)
      );

    if (candidate) {
      picked.push(candidate);
      dayUsedIds.add(candidate.id);
      globalUsedIds.add(candidate.id);
    }

    groupCursor += 1;
    guard += 1;
  }

  return picked;
}

export function generateProgram(input: GenerateProgramInput): GeneratedProgram {
  const allowedDifficulty = DIFFICULTY_ALLOWLIST[input.experienceLevel];
  const prescription = PRESCRIPTIONS[input.goalType];
  const usableExercises = input.exercises.filter((exercise) =>
    isUsable(exercise, input.equipmentAccess, allowedDifficulty)
  );

  const archetypes = splitForFrequency(input.workoutsPerWeek);
  const globalUsedIds = new Set<string>();
  const nameOccurrences = new Map<string, number>();

  const days: GeneratedDay[] = archetypes.map((archetype, dayIndex) => {
    const picked = pickExercisesForDay(archetype, usableExercises, globalUsedIds);

    const exercises: GeneratedExercisePrescription[] = picked.map((exercise, orderIndex) => ({
      exerciseId: exercise.id,
      orderIndex,
      targetSets: prescription.sets,
      targetRepsMin: prescription.repsMin,
      targetRepsMax: prescription.repsMax,
      restSeconds: prescription.restSeconds,
    }));

    const occurrenceTotal = archetypes.filter((a) => a.name === archetype.name).length;
    const occurrenceIndex = (nameOccurrences.get(archetype.name) ?? 0) + 1;
    nameOccurrences.set(archetype.name, occurrenceIndex);
    const name =
      occurrenceTotal > 1 ? `${archetype.name} ${String.fromCharCode(64 + occurrenceIndex)}` : archetype.name;

    return { name, dayIndex, exercises };
  });

  return {
    name: 'Your Training Plan',
    days,
  };
}
