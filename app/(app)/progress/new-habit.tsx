import { zodResolver } from '@hookform/resolvers/zod';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { ChoiceGroup } from '@/components/ui/ChoiceGroup';
import { Screen } from '@/components/ui/Screen';
import { Stepper } from '@/components/ui/Stepper';
import { TextField } from '@/components/ui/TextField';
import { useCreateHabit } from '@/features/habits/hooks/useCreateHabit';
import {
  createHabitSchema,
  habitFrequencyOptions,
  habitIconOptions,
  type CreateHabitFormInput,
} from '@/features/habits/habits.schemas';

const FREQUENCY_CHOICES = habitFrequencyOptions.map((value) => ({
  value,
  label: value === 'daily' ? 'Every day' : 'Certain days per week',
}));

export default function NewHabit() {
  const createHabit = useCreateHabit();
  const { control, handleSubmit, watch, setValue } = useForm<CreateHabitFormInput>({
    resolver: zodResolver(createHabitSchema),
    defaultValues: {
      name: '',
      icon: habitIconOptions[0].value,
      frequency: 'daily',
      targetPerPeriod: 1,
    },
  });

  const frequency = watch('frequency');

  const onSubmit = (values: CreateHabitFormInput) => {
    createHabit.mutate(
      {
        name: values.name,
        icon: values.icon,
        frequency: values.frequency,
        targetPerPeriod: values.frequency === 'daily' ? 1 : values.targetPerPeriod,
      },
      { onSuccess: () => router.back() }
    );
  };

  return (
    <Screen>
      <View className="mb-6 flex-row items-center gap-3">
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color="#4F46E5" />
        </Pressable>
        <Text className="font-bold text-2xl text-ink dark:text-ink-dark">New habit</Text>
      </View>

      <TextField
        control={control}
        name="name"
        label="What do you want to build?"
        placeholder="e.g. Drink water"
      />
      <ChoiceGroup control={control} name="icon" label="Category" options={[...habitIconOptions]} />
      <ChoiceGroup control={control} name="frequency" label="How often?" options={FREQUENCY_CHOICES} />

      {frequency === 'weekly' ? (
        <View className="mb-4 items-center">
          <Stepper
            label="Times per week"
            value={watch('targetPerPeriod')}
            onChange={(value) => setValue('targetPerPeriod', value)}
            min={1}
            max={7}
          />
        </View>
      ) : null}

      {createHabit.isError ? (
        <Text className="mb-3 text-danger-500 text-sm">{createHabit.error.message}</Text>
      ) : null}

      <View className="mt-2">
        <Button
          label="Create habit"
          size="lg"
          onPress={handleSubmit(onSubmit)}
          disabled={createHabit.isPending}
        />
      </View>
    </Screen>
  );
}
