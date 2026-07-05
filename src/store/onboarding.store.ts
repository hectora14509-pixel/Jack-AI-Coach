import { create } from 'zustand';

import type {
  ActivityLevelOption,
  CoachToneOption,
  ExperienceLevelOption,
  GoalTypeOption,
  PreferredWorkoutTimeOption,
  SexOption,
  UnitsOption,
} from '@/lib/schemas/profile.schema';

interface OnboardingData {
  fullName?: string;
  dateOfBirth?: string;
  sex?: SexOption;
  heightCm?: number;
  units?: UnitsOption;
  goalType?: GoalTypeOption;
  targetWeightKg?: number;
  targetDate?: string;
  activityLevel?: ActivityLevelOption;
  workoutsPerWeek?: number;
  experienceLevel?: ExperienceLevelOption;
  equipmentAccess?: string[];
  preferredWorkoutTime?: PreferredWorkoutTimeOption;
  coachTone?: CoachToneOption;
  injuriesNote?: string;
  generalNote?: string;
  referralCode?: string;
}

interface OnboardingState {
  data: OnboardingData;
  update: (patch: Partial<OnboardingData>) => void;
  reset: () => void;
}

export const useOnboardingStore = create<OnboardingState>((set) => ({
  data: {},
  update: (patch) => set((state) => ({ data: { ...state.data, ...patch } })),
  reset: () => set({ data: {} }),
}));
