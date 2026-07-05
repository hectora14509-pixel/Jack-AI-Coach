import { z } from 'zod';

// Mirrors the CHECK constraints in supabase/migrations/0002_identity.sql —
// keep these enums in sync with the database if either one changes.

export const sexOptions = ['male', 'female', 'other', 'prefer_not_to_say'] as const;
export const experienceLevelOptions = ['beginner', 'intermediate', 'advanced'] as const;
export const goalTypeOptions = [
  'lose_weight',
  'gain_muscle',
  'maintain',
  'improve_endurance',
  'general_health',
] as const;
export const activityLevelOptions = ['sedentary', 'light', 'moderate', 'active', 'very_active'] as const;
export const preferredWorkoutTimeOptions = ['morning', 'afternoon', 'evening', 'flexible'] as const;
export const unitsOptions = ['metric', 'imperial'] as const;
export const coachToneOptions = ['encouraging', 'direct', 'playful'] as const;

export type SexOption = (typeof sexOptions)[number];
export type ExperienceLevelOption = (typeof experienceLevelOptions)[number];
export type GoalTypeOption = (typeof goalTypeOptions)[number];
export type ActivityLevelOption = (typeof activityLevelOptions)[number];
export type PreferredWorkoutTimeOption = (typeof preferredWorkoutTimeOptions)[number];
export type UnitsOption = (typeof unitsOptions)[number];
export type CoachToneOption = (typeof coachToneOptions)[number];

export const sexLabels: Record<SexOption, string> = {
  male: 'Male',
  female: 'Female',
  other: 'Other',
  prefer_not_to_say: 'Prefer not to say',
};

export const experienceLevelLabels: Record<ExperienceLevelOption, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

export const goalTypeLabels: Record<GoalTypeOption, string> = {
  lose_weight: 'Lose weight',
  gain_muscle: 'Build muscle',
  maintain: 'Maintain & feel good',
  improve_endurance: 'Improve endurance',
  general_health: 'General health',
};

export const activityLevelLabels: Record<ActivityLevelOption, string> = {
  sedentary: 'Sedentary',
  light: 'Lightly active',
  moderate: 'Moderately active',
  active: 'Active',
  very_active: 'Very active',
};

export const preferredWorkoutTimeLabels: Record<PreferredWorkoutTimeOption, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
  flexible: 'Flexible',
};

export const unitsLabels: Record<UnitsOption, string> = {
  metric: 'Metric (kg, cm)',
  imperial: 'Imperial (lb, in)',
};

export const coachToneLabels: Record<CoachToneOption, string> = {
  encouraging: 'Encouraging & supportive',
  direct: 'Direct & no-nonsense',
  playful: 'Playful & upbeat',
};

export const profileSchema = z.object({
  fullName: z.string().trim().min(1).max(120),
  dateOfBirth: z.string().date().optional(),
  sex: z.enum(sexOptions).optional(),
  heightCm: z.coerce.number().positive().max(300).optional(),
  experienceLevel: z.enum(experienceLevelOptions),
});

export type ProfileInput = z.infer<typeof profileSchema>;

export const userGoalSchema = z.object({
  goalType: z.enum(goalTypeOptions),
  targetWeightKg: z.coerce.number().positive().max(500).optional(),
  targetDate: z.string().date().optional(),
  activityLevel: z.enum(activityLevelOptions),
  workoutsPerWeek: z.coerce.number().int().min(1).max(7),
});

export type UserGoalInput = z.infer<typeof userGoalSchema>;

export const userPreferencesSchema = z.object({
  preferredWorkoutTime: z.enum(preferredWorkoutTimeOptions),
  equipmentAccess: z.array(z.string()).min(1, 'Select at least one option'),
  units: z.enum(unitsOptions),
  coachVoiceEnabled: z.boolean(),
  coachTone: z.enum(coachToneOptions),
  notificationOptIn: z.boolean(),
});

export type UserPreferencesInput = z.infer<typeof userPreferencesSchema>;
