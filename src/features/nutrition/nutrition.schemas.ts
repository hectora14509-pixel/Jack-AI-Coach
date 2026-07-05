import { z } from 'zod';

export const customFoodSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(120),
  servingSizeQty: z.coerce.number().positive('Enter a serving size'),
  servingSizeUnit: z.string().trim().min(1, 'Enter a unit (e.g. g, cup, slice)').max(20),
  calories: z.coerce.number().min(0, 'Enter calories'),
  proteinG: z.coerce.number().min(0),
  carbsG: z.coerce.number().min(0),
  fatG: z.coerce.number().min(0),
});

export type CustomFoodInput = z.infer<typeof customFoodSchema>;
