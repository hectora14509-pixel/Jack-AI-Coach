import { supabase } from '@/services/supabase/client';

export interface CompleteOnboardingPayload {
  profile: {
    fullName: string;
    dateOfBirth: string;
    sex: string;
    heightCm: number;
    experienceLevel: string;
  };
  goal: {
    goalType: string;
    targetWeightKg?: number;
    activityLevel: string;
    workoutsPerWeek: number;
  };
  preferences: {
    units: string;
    equipmentAccess: string[];
    preferredWorkoutTime: string;
    coachTone: string;
  };
  notes: {
    injuries?: string;
    general?: string;
  };
  referralCode?: string;
}

export async function completeOnboarding(payload: CompleteOnboardingPayload) {
  const { data, error } = await supabase.functions.invoke('complete-onboarding', {
    body: payload,
  });
  if (error) throw error;
  return data;
}
