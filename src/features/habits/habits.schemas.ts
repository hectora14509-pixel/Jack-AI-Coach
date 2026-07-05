import { z } from 'zod';

export const habitIconOptions = [
  { value: 'water-outline', label: 'Water' },
  { value: 'book-outline', label: 'Reading' },
  { value: 'moon-outline', label: 'Sleep' },
  { value: 'walk-outline', label: 'Walking' },
  { value: 'sunny-outline', label: 'Morning routine' },
  { value: 'heart-outline', label: 'Wellness' },
  { value: 'leaf-outline', label: 'Mindfulness' },
  { value: 'nutrition-outline', label: 'Nutrition' },
] as const;

export const habitFrequencyOptions = ['daily', 'weekly'] as const;

export const createHabitSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(80),
  icon: z.string(),
  frequency: z.enum(habitFrequencyOptions),
  targetPerPeriod: z.coerce.number().int().min(1).max(7),
});

export type CreateHabitFormInput = z.infer<typeof createHabitSchema>;
