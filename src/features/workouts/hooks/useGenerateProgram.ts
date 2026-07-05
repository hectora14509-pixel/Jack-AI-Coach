import { useMutation, useQueryClient } from '@tanstack/react-query';

import { generateProgram } from '@/services/workouts/programGenerator';
import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';
import type { Database } from '@/types/database.types';

type ExperienceLevel = Database['public']['Tables']['profiles']['Row']['experience_level'];
type GoalType = Database['public']['Tables']['user_goals']['Row']['goal_type'];

export interface GenerateProgramVariables {
  experienceLevel: ExperienceLevel;
  goalType: GoalType;
  workoutsPerWeek: number;
  equipmentAccess: string[];
}

export function useGenerateProgram() {
  const userId = useSessionStore((state) => state.session?.user.id);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (variables: GenerateProgramVariables) => {
      const { data: exercises, error: exercisesError } = await supabase.from('exercises').select('*');
      if (exercisesError) throw exercisesError;

      const generated = generateProgram({ ...variables, exercises: exercises ?? [] });

      const { data: program, error: programError } = await supabase
        .from('workout_programs')
        .insert({
          user_id: userId!,
          name: generated.name,
          goal_type: variables.goalType,
          source: 'template',
        })
        .select()
        .single();
      if (programError) throw programError;

      for (const day of generated.days) {
        const { data: dayRow, error: dayError } = await supabase
          .from('workout_days')
          .insert({ program_id: program.id, day_index: day.dayIndex, name: day.name })
          .select()
          .single();
        if (dayError) throw dayError;

        if (day.exercises.length > 0) {
          const { error: dayExercisesError } = await supabase.from('workout_day_exercises').insert(
            day.exercises.map((exercise) => ({
              workout_day_id: dayRow.id,
              exercise_id: exercise.exerciseId,
              order_index: exercise.orderIndex,
              target_sets: exercise.targetSets,
              target_reps_min: exercise.targetRepsMin,
              target_reps_max: exercise.targetRepsMax,
              rest_seconds: exercise.restSeconds,
            }))
          );
          if (dayExercisesError) throw dayExercisesError;
        }
      }

      return program;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['active-program', userId] });
    },
  });
}
