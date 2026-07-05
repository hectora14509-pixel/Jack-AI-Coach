import { zodResolver } from '@hookform/resolvers/zod';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { useCreateCustomFood } from '@/features/nutrition/hooks/useCreateCustomFood';
import { customFoodSchema, type CustomFoodInput } from '@/features/nutrition/nutrition.schemas';

export default function NewFood() {
  const createFood = useCreateCustomFood();
  const { control, handleSubmit } = useForm<CustomFoodInput>({
    resolver: zodResolver(customFoodSchema),
    defaultValues: {
      name: '',
      servingSizeQty: 1,
      servingSizeUnit: 'serving',
      calories: 0,
      proteinG: 0,
      carbsG: 0,
      fatG: 0,
    },
  });

  const onSubmit = (values: CustomFoodInput) => {
    createFood.mutate(
      {
        name: values.name,
        servingSizeQty: values.servingSizeQty,
        servingSizeUnit: values.servingSizeUnit,
        calories: values.calories,
        proteinG: values.proteinG,
        carbsG: values.carbsG,
        fatG: values.fatG,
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
        <Text className="font-bold text-2xl text-ink dark:text-ink-dark">New food</Text>
      </View>

      <TextField control={control} name="name" label="Name" />

      <View className="flex-row gap-3">
        <View className="flex-1">
          <TextField control={control} name="servingSizeQty" label="Serving size" keyboardType="numeric" />
        </View>
        <View className="flex-1">
          <TextField control={control} name="servingSizeUnit" label="Unit" placeholder="g, cup, slice…" />
        </View>
      </View>

      <TextField control={control} name="calories" label="Calories" keyboardType="numeric" />

      <View className="flex-row gap-3">
        <View className="flex-1">
          <TextField control={control} name="proteinG" label="Protein (g)" keyboardType="numeric" />
        </View>
        <View className="flex-1">
          <TextField control={control} name="carbsG" label="Carbs (g)" keyboardType="numeric" />
        </View>
        <View className="flex-1">
          <TextField control={control} name="fatG" label="Fat (g)" keyboardType="numeric" />
        </View>
      </View>

      {createFood.isError ? (
        <Text className="mb-3 text-danger-500 text-sm">{createFood.error.message}</Text>
      ) : null}

      <View className="mt-2">
        <Button
          label="Save food"
          size="lg"
          onPress={handleSubmit(onSubmit)}
          disabled={createFood.isPending}
        />
      </View>
    </Screen>
  );
}
