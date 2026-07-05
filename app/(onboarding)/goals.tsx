import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { ChoiceGroup } from '@/components/ui/ChoiceGroup';
import { ProgressDots } from '@/components/ui/ProgressDots';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { goalSchema, type GoalInput } from '@/features/onboarding/onboarding.schemas';
import {
  activityLevelLabels,
  activityLevelOptions,
  goalTypeLabels,
  goalTypeOptions,
} from '@/lib/schemas/profile.schema';
import { useOnboardingStore } from '@/store/onboarding.store';

const GOAL_CHOICES = goalTypeOptions.map((value) => ({ value, label: goalTypeLabels[value] }));

const ACTIVITY_CHOICES = activityLevelOptions.map((value) => ({ value, label: activityLevelLabels[value] }));

const WORKOUTS_PER_WEEK_CHOICES = Array.from({ length: 7 }, (_, i) => ({
  value: String(i + 1),
  label: `${i + 1} day${i === 0 ? '' : 's'} / week`,
}));

export default function Goals() {
  const data = useOnboardingStore((state) => state.data);
  const update = useOnboardingStore((state) => state.update);

  const { control, handleSubmit } = useForm<GoalInput>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      goalType: data.goalType,
      targetWeight: data.targetWeightKg,
      activityLevel: data.activityLevel,
      workoutsPerWeek: data.workoutsPerWeek ?? 3,
    },
  });

  const onSubmit = (values: GoalInput) => {
    update({
      goalType: values.goalType,
      targetWeightKg: values.targetWeight,
      activityLevel: values.activityLevel,
      workoutsPerWeek: values.workoutsPerWeek,
    });
    router.push('/(onboarding)/experience');
  };

  return (
    <Screen>
      <ProgressDots total={4} currentIndex={1} />
      <Text className="mb-1 font-bold text-2xl text-ink dark:text-ink-dark">Your goal</Text>
      <Text className="mb-6 text-base text-ink-muted dark:text-ink-muted-dark">
        Jack builds your plan around this.
      </Text>

      <ChoiceGroup control={control} name="goalType" label="What's your main goal?" options={GOAL_CHOICES} />
      <TextField
        control={control}
        name="targetWeight"
        label="Target weight (optional)"
        keyboardType="numeric"
      />
      <ChoiceGroup
        control={control}
        name="activityLevel"
        label="How active is your daily life?"
        options={ACTIVITY_CHOICES}
      />
      <ChoiceGroup
        control={control}
        name="workoutsPerWeek"
        label="How many days a week can you train?"
        options={WORKOUTS_PER_WEEK_CHOICES}
      />

      <View className="mt-2">
        <Button label="Continue" size="lg" onPress={handleSubmit(onSubmit)} />
      </View>
    </Screen>
  );
}
