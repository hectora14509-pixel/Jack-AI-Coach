import { zodResolver } from '@hookform/resolvers/zod';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { useLatestMeasurements } from '@/features/progress/hooks/useLatestMeasurements';
import { useLogMeasurements } from '@/features/progress/hooks/useLogMeasurements';
import { measurementsSchema, type MeasurementsInput } from '@/features/progress/progress.schemas';

export default function Measurements() {
  const { data: latest } = useLatestMeasurements();
  const logMeasurements = useLogMeasurements();

  const { control, handleSubmit } = useForm<MeasurementsInput>({
    resolver: zodResolver(measurementsSchema),
    defaultValues: {
      chestCm: latest?.chest_cm ?? undefined,
      waistCm: latest?.waist_cm ?? undefined,
      hipsCm: latest?.hips_cm ?? undefined,
      armCm: latest?.arm_cm ?? undefined,
      thighCm: latest?.thigh_cm ?? undefined,
    },
  });

  const onSubmit = (values: MeasurementsInput) => {
    logMeasurements.mutate(
      {
        chestCm: values.chestCm,
        waistCm: values.waistCm,
        hipsCm: values.hipsCm,
        armCm: values.armCm,
        thighCm: values.thighCm,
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
        <Text className="font-bold text-2xl text-ink dark:text-ink-dark">Log measurements</Text>
      </View>
      <Text className="mb-6 text-base text-ink-muted dark:text-ink-muted-dark">
        Leave anything blank you&apos;d rather skip.
      </Text>

      <TextField control={control} name="chestCm" label="Chest (cm)" keyboardType="numeric" />
      <TextField control={control} name="waistCm" label="Waist (cm)" keyboardType="numeric" />
      <TextField control={control} name="hipsCm" label="Hips (cm)" keyboardType="numeric" />
      <TextField control={control} name="armCm" label="Arm (cm)" keyboardType="numeric" />
      <TextField control={control} name="thighCm" label="Thigh (cm)" keyboardType="numeric" />

      {logMeasurements.isError ? (
        <Text className="mb-3 text-danger-500 text-sm">{logMeasurements.error.message}</Text>
      ) : null}

      <View className="mt-2">
        <Button
          label="Save measurements"
          size="lg"
          onPress={handleSubmit(onSubmit)}
          disabled={logMeasurements.isPending}
        />
      </View>
    </Screen>
  );
}
