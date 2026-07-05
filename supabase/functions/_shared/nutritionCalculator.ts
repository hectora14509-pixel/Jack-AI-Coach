/**
 * Deno-side mirror of src/services/nutrition/targetsCalculator.ts (Phase 4).
 * Kept identical intentionally — Deno (Edge Functions) and the Expo app are
 * separate runtimes that can't share a module, so this is a deliberate,
 * documented duplication of one small pure function rather than a genuine
 * DRY violation. Update both if the formula ever changes.
 */

type Sex = 'male' | 'female' | 'other' | 'prefer_not_to_say';
type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
type GoalType = 'lose_weight' | 'gain_muscle' | 'maintain' | 'improve_endurance' | 'general_health';

export interface CalculateTargetsInput {
  sex: Sex;
  dateOfBirth: string;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goalType: GoalType;
}

export interface CalculatedTargets {
  caloriesTarget: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
}

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

const CALORIE_ADJUSTMENTS: Record<GoalType, number> = {
  lose_weight: -500,
  gain_muscle: 300,
  maintain: 0,
  general_health: 0,
  improve_endurance: 0,
};

const PROTEIN_G_PER_KG: Record<GoalType, number> = {
  lose_weight: 2.0,
  gain_muscle: 2.0,
  maintain: 1.6,
  general_health: 1.6,
  improve_endurance: 1.6,
};

const FAT_PERCENT_OF_CALORIES = 0.25;
const MINIMUM_CALORIES = 1200;

function calculateAge(dateOfBirth: string): number {
  const dob = new Date(dateOfBirth);
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const hasHadBirthdayThisYear =
    today.getMonth() > dob.getMonth() ||
    (today.getMonth() === dob.getMonth() && today.getDate() >= dob.getDate());
  if (!hasHadBirthdayThisYear) age -= 1;
  return age;
}

function calculateBmr(sex: Sex, weightKg: number, heightCm: number, age: number): number {
  const male = 10 * weightKg + 6.25 * heightCm - 5 * age + 5;
  const female = 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
  if (sex === 'male') return male;
  if (sex === 'female') return female;
  return (male + female) / 2;
}

export function calculateNutritionTargets(input: CalculateTargetsInput): CalculatedTargets {
  const age = calculateAge(input.dateOfBirth);
  const bmr = calculateBmr(input.sex, input.weightKg, input.heightCm, age);
  const tdee = bmr * ACTIVITY_MULTIPLIERS[input.activityLevel];
  const calories = Math.max(MINIMUM_CALORIES, Math.round(tdee + CALORIE_ADJUSTMENTS[input.goalType]));

  const proteinG = Math.round(input.weightKg * PROTEIN_G_PER_KG[input.goalType]);
  const fatG = Math.round((calories * FAT_PERCENT_OF_CALORIES) / 9);
  const carbsG = Math.max(0, Math.round((calories - proteinG * 4 - fatG * 9) / 4));

  return {
    caloriesTarget: calories,
    proteinTargetG: proteinG,
    carbsTargetG: carbsG,
    fatTargetG: fatG,
  };
}
