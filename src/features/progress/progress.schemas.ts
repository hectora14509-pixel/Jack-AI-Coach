import { z } from 'zod';

export const measurementsSchema = z.object({
  chestCm: z.coerce.number().positive().optional(),
  waistCm: z.coerce.number().positive().optional(),
  hipsCm: z.coerce.number().positive().optional(),
  armCm: z.coerce.number().positive().optional(),
  thighCm: z.coerce.number().positive().optional(),
});

export type MeasurementsInput = z.infer<typeof measurementsSchema>;
