import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { ChoiceGroup } from '@/components/ui/ChoiceGroup';
import { DateField } from '@/components/ui/DateField';
import { ProgressDots } from '@/components/ui/ProgressDots';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { aboutYouSchema, type AboutYouInput } from '@/features/onboarding/onboarding.schemas';
import { sexOptions, unitsOptions } from '@/lib/schemas/profile.schema';
import { useOnboardingStore } from '@/store/onboarding.store';

const SEX_CHOICES = sexOptions.map((value) => ({
  value,
  label: value
    .split('_')
    .map((word) => word[0]?.toUpperCase() + word.slice(1))
    .join(' '),
}));

const UNITS_CHOICES = unitsOptions.map((value) => ({
  value,
  label: value === 'metric' ? 'Metric (kg, cm)' : 'Imperial (lb, in)',
}));

export default function AboutYou() {
  const data = useOnboardingStore((state) => state.data);
  const update = useOnboardingStore((state) => state.update);

  const { control, handleSubmit, watch } = useForm<AboutYouInput>({
    resolver: zodResolver(aboutYouSchema),
    defaultValues: {
      fullName: data.fullName ?? '',
      dateOfBirth: data.dateOfBirth,
      sex: data.sex,
      units: data.units ?? 'imperial',
      height: undefined,
    },
  });

  const units = watch('units');

  const onSubmit = (values: AboutYouInput) => {
    const heightCm = values.units === 'imperial' ? values.height * 2.54 : values.height;
    update({
      fullName: values.fullName,
      dateOfBirth: values.dateOfBirth,
      sex: values.sex,
      units: values.units,
      heightCm: Math.round(heightCm * 10) / 10,
    });
    router.push('/(onboarding)/goals');
  };

  return (
    <Screen>
      <ProgressDots total={4} currentIndex={0} />
      <Text className="mb-1 font-bold text-2xl text-ink dark:text-ink-dark">About you</Text>
      <Text className="mb-6 text-base text-ink-muted dark:text-ink-muted-dark">
        Jack uses this to personalize everything from day one.
      </Text>

      <TextField control={control} name="fullName" label="Full name" autoComplete="name" />
      <DateField control={control} name="dateOfBirth" label="Date of birth" maximumDate={new Date()} />
      <ChoiceGroup control={control} name="sex" label="Sex" options={SEX_CHOICES} />
      <ChoiceGroup control={control} name="units" label="Units" options={UNITS_CHOICES} />
      <TextField
        control={control}
        name="height"
        label={units === 'imperial' ? 'Height (inches)' : 'Height (cm)'}
        keyboardType="numeric"
      />

      <View className="mt-2">
        <Button label="Continue" size="lg" onPress={handleSubmit(onSubmit)} />
      </View>
    </Screen>
  );
}
