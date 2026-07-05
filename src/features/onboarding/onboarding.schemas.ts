import { z } from 'zod';

import {
  activityLevelOptions,
  coachToneOptions,
  experienceLevelOptions,
  goalTypeOptions,
  preferredWorkoutTimeOptions,
  sexOptions,
  unitsOptions,
} from '@/lib/schemas/profile.schema';

export const aboutYouSchema = z.object({
  fullName: z.string().trim().min(1, 'Enter your name').max(120),
  dateOfBirth: z.string().date('Select your date of birth'),
  sex: z.enum(sexOptions),
  units: z.enum(unitsOptions),
  height: z.coerce.number().positive('Enter your height'),
});

export type AboutYouInput = z.infer<typeof aboutYouSchema>;

export const goalSchema = z.object({
  goalType: z.enum(goalTypeOptions),
  targetWeight: z.coerce.number().positive().optional(),
  activityLevel: z.enum(activityLevelOptions),
  workoutsPerWeek: z.coerce.number().int().min(1).max(7),
});

export type GoalInput = z.infer<typeof goalSchema>;

export const experienceSchema = z.object({
  experienceLevel: z.enum(experienceLevelOptions),
  equipmentAccess: z.array(z.string()).min(1, 'Select at least one option'),
  preferredWorkoutTime: z.enum(preferredWorkoutTimeOptions),
  coachTone: z.enum(coachToneOptions),
});

export type ExperienceInput = z.infer<typeof experienceSchema>;

export const aboutJackSchema = z.object({
  injuriesNote: z.string().trim().max(500).optional(),
  generalNote: z.string().trim().max(500).optional(),
});

export type AboutJackInput = z.infer<typeof aboutJackSchema>;
