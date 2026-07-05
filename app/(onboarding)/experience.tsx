import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { ChoiceGroup } from '@/components/ui/ChoiceGroup';
import { ProgressDots } from '@/components/ui/ProgressDots';
import { Screen } from '@/components/ui/Screen';
import { EQUIPMENT_OPTIONS } from '@/constants/equipment';
import { experienceSchema, type ExperienceInput } from '@/features/onboarding/onboarding.schemas';
import {
  coachToneLabels,
  coachToneOptions,
  experienceLevelLabels,
  experienceLevelOptions,
  preferredWorkoutTimeLabels,
  preferredWorkoutTimeOptions,
} from '@/lib/schemas/profile.schema';
import { useOnboardingStore } from '@/store/onboarding.store';

const EXPERIENCE_CHOICES = experienceLevelOptions.map((value) => ({
  value,
  label: experienceLevelLabels[value],
}));

const EQUIPMENT_CHOICES = EQUIPMENT_OPTIONS.map((option) => ({ ...option }));

const TIME_CHOICES = preferredWorkoutTimeOptions.map((value) => ({
  value,
  label: preferredWorkoutTimeLabels[value],
}));

const TONE_CHOICES = coachToneOptions.map((value) => ({ value, label: coachToneLabels[value] }));

export default function Experience() {
  const data = useOnboardingStore((state) => state.data);
  const update = useOnboardingStore((state) => state.update);

  const { control, handleSubmit } = useForm<ExperienceInput>({
    resolver: zodResolver(experienceSchema),
    defaultValues: {
      experienceLevel: data.experienceLevel,
      equipmentAccess: data.equipmentAccess ?? [],
      preferredWorkoutTime: data.preferredWorkoutTime,
      coachTone: data.coachTone,
    },
  });

  const onSubmit = (values: ExperienceInput) => {
    update(values);
    router.push('/(onboarding)/about-jack');
  };

  return (
    <Screen>
      <ProgressDots total={4} currentIndex={2} />
      <Text className="mb-1 font-bold text-2xl text-ink dark:text-ink-dark">Training style</Text>
      <Text className="mb-6 text-base text-ink-muted dark:text-ink-muted-dark">
        This shapes how Jack talks to you and what he puts in your plan.
      </Text>

      <ChoiceGroup
        control={control}
        name="experienceLevel"
        label="Your training experience"
        options={EXPERIENCE_CHOICES}
      />
      <ChoiceGroup
        control={control}
        name="equipmentAccess"
        label="What equipment do you have?"
        options={EQUIPMENT_CHOICES}
        multiple
      />
      <ChoiceGroup
        control={control}
        name="preferredWorkoutTime"
        label="When do you usually train?"
        options={TIME_CHOICES}
      />
      <ChoiceGroup
        control={control}
        name="coachTone"
        label="How should Jack coach you?"
        options={TONE_CHOICES}
      />

      <View className="mt-2">
        <Button label="Continue" size="lg" onPress={handleSubmit(onSubmit)} />
      </View>
    </Screen>
  );
}
