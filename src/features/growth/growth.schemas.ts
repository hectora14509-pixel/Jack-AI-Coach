import { z } from 'zod';

export const challengeTypeOptions = ['workout_count', 'streak', 'weight_loss', 'custom'] as const;

export const challengeTypeLabels: Record<(typeof challengeTypeOptions)[number], string> = {
  workout_count: 'Workout count',
  streak: 'Habit streak',
  weight_loss: 'Weight loss',
  custom: 'Custom',
};

export const challengeVisibilityOptions = ['public', 'private'] as const;

export const createChallengeSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter a name').max(80),
    description: z.string().trim().max(300).optional(),
    challengeType: z.enum(challengeTypeOptions),
    startDate: z.string(),
    endDate: z.string(),
    visibility: z.enum(challengeVisibilityOptions),
  })
  .refine((value) => new Date(value.endDate) > new Date(value.startDate), {
    message: 'End date must be after the start date',
    path: ['endDate'],
  });

export type CreateChallengeFormInput = z.infer<typeof createChallengeSchema>;
