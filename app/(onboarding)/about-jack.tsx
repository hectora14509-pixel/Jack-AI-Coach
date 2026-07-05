import { zodResolver } from '@hookform/resolvers/zod';
import { Redirect } from 'expo-router';
import { useForm } from 'react-hook-form';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { ProgressDots } from '@/components/ui/ProgressDots';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { useCompleteOnboarding } from '@/features/onboarding/hooks/useCompleteOnboarding';
import { aboutJackSchema, type AboutJackInput } from '@/features/onboarding/onboarding.schemas';
import { useOnboardingStore } from '@/store/onboarding.store';

export default function AboutJack() {
  const data = useOnboardingStore((state) => state.data);
  const reset = useOnboardingStore((state) => state.reset);
  const completeOnboarding = useCompleteOnboarding();

  const { control, handleSubmit } = useForm<AboutJackInput>({
    resolver: zodResolver(aboutJackSchema),
    defaultValues: { injuriesNote: '', generalNote: '' },
  });

  const hasRequiredData =
    data.fullName &&
    data.dateOfBirth &&
    data.sex &&
    data.heightCm &&
    data.units &&
    data.goalType &&
    data.activityLevel &&
    data.workoutsPerWeek &&
    data.experienceLevel &&
    data.equipmentAccess &&
    data.preferredWorkoutTime &&
    data.coachTone;

  if (!hasRequiredData) {
    return <Redirect href="/(onboarding)/about-you" />;
  }

  const onSubmit = (values: AboutJackInput) => {
    completeOnboarding.mutate(
      {
        profile: {
          fullName: data.fullName!,
          dateOfBirth: data.dateOfBirth!,
          sex: data.sex!,
          heightCm: data.heightCm!,
          experienceLevel: data.experienceLevel!,
        },
        goal: {
          goalType: data.goalType!,
          targetWeightKg: data.targetWeightKg,
          activityLevel: data.activityLevel!,
          workoutsPerWeek: data.workoutsPerWeek!,
        },
        preferences: {
          units: data.units!,
          equipmentAccess: data.equipmentAccess!,
          preferredWorkoutTime: data.preferredWorkoutTime!,
          coachTone: data.coachTone!,
        },
        notes: {
          injuries: values.injuriesNote || undefined,
          general: values.generalNote || undefined,
        },
        referralCode: data.referralCode,
      },
      { onSuccess: () => reset() }
    );
  };

  return (
    <Screen>
      <ProgressDots total={4} currentIndex={3} />
      <Text className="mb-1 font-bold text-2xl text-ink dark:text-ink-dark">Anything Jack should know?</Text>
      <Text className="mb-6 text-base text-ink-muted dark:text-ink-muted-dark">
        Optional, but this is how Jack remembers what matters to you from day one.
      </Text>

      <TextField
        control={control}
        name="injuriesNote"
        label="Any injuries or physical limitations?"
        placeholder="e.g. lower back is sensitive, avoid heavy deadlifts"
        multiline
        numberOfLines={3}
      />
      <TextField
        control={control}
        name="generalNote"
        label="Anything else that would help?"
        placeholder="e.g. I get bored easily, I travel a lot for work"
        multiline
        numberOfLines={3}
      />

      {completeOnboarding.isError ? (
        <Text className="mb-3 text-danger-500 text-sm">{completeOnboarding.error.message}</Text>
      ) : null}

      <View className="mt-2">
        <Button
          label="Meet Jack"
          size="lg"
          onPress={handleSubmit(onSubmit)}
          disabled={completeOnboarding.isPending}
        />
      </View>
    </Screen>
  );
}
