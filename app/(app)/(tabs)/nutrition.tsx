import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { Stepper } from '@/components/ui/Stepper';
import { MacroBar } from '@/features/nutrition/components/MacroBar';
import { useGenerateNutritionTargets } from '@/features/nutrition/hooks/useGenerateNutritionTargets';
import { useNutritionTargets } from '@/features/nutrition/hooks/useNutritionTargets';
import { useRemoveMealLogItem } from '@/features/nutrition/hooks/useRemoveMealLogItem';
import { useTodayMealLogs } from '@/features/nutrition/hooks/useTodayMealLogs';
import { useActiveGoal } from '@/features/profile/hooks/useActiveGoal';
import { useProfile } from '@/features/profile/hooks/useProfile';
import { useLatestWeight } from '@/features/progress/hooks/useLatestWeight';
import { useLogWeight } from '@/features/progress/hooks/useLogWeight';
import type { Database } from '@/types/database.types';

type MealType = Database['public']['Tables']['meal_logs']['Row']['meal_type'];

const MEAL_TYPE_ORDER: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];
const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snacks',
};

export default function Nutrition() {
  const { data: profile } = useProfile();
  const { data: goal } = useActiveGoal();
  const { data: latestWeight } = useLatestWeight();
  const { data: targets, isLoading: isTargetsLoading } = useNutritionTargets();
  const { data: mealData, isLoading: isMealsLoading } = useTodayMealLogs();
  const generateTargets = useGenerateNutritionTargets();
  const logWeight = useLogWeight();
  const removeItem = useRemoveMealLogItem();

  const [weightPromptVisible, setWeightPromptVisible] = useState(false);
  const [weightInput, setWeightInput] = useState(70);

  const runGenerate = (weightKg: number) => {
    if (!profile || !goal) return;
    generateTargets.mutate({
      sex: profile.sex ?? 'prefer_not_to_say',
      dateOfBirth: profile.date_of_birth!,
      heightCm: profile.height_cm!,
      weightKg,
      activityLevel: goal.activity_level,
      goalType: goal.goal_type,
    });
  };

  const handleSetup = () => {
    if (!profile || !goal) return;
    if (!latestWeight) {
      setWeightPromptVisible(true);
      return;
    }
    runGenerate(latestWeight.weight_kg);
  };

  const handleConfirmWeight = () => {
    logWeight.mutate(weightInput, {
      onSuccess: (newWeight) => {
        setWeightPromptVisible(false);
        runGenerate(newWeight.weight_kg);
      },
    });
  };

  if (isTargetsLoading || isMealsLoading) {
    return (
      <Screen scroll={false}>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      </Screen>
    );
  }

  if (!targets) {
    return (
      <Screen scroll={false}>
        <EmptyState
          icon="nutrition-outline"
          title="Set up your nutrition"
          description="Jack will calculate daily calorie and macro targets from your goal, activity, and stats."
          actionLabel={
            generateTargets.isPending || logWeight.isPending ? 'Calculating…' : 'Set up my targets'
          }
          onAction={handleSetup}
        />

        <Sheet visible={weightPromptVisible} onClose={() => setWeightPromptVisible(false)}>
          <Text className="mb-1 font-bold text-xl text-ink dark:text-ink-dark">
            What&apos;s your current weight?
          </Text>
          <Text className="mb-6 text-base text-ink-muted dark:text-ink-muted-dark">
            Jack needs this to calculate your targets accurately.
          </Text>
          <View className="mb-6 items-center">
            <Stepper value={weightInput} onChange={setWeightInput} min={30} max={300} step={0.5} />
          </View>
          <Button label="Continue" onPress={handleConfirmWeight} disabled={logWeight.isPending} />
        </Sheet>
      </Screen>
    );
  }

  const totals = mealData?.totals ?? { calories: 0, protein: 0, carbs: 0, fat: 0 };
  const mealLogs = mealData?.mealLogs ?? [];

  return (
    <Screen>
      <Text className="mb-6 font-bold text-3xl text-ink dark:text-ink-dark">Nutrition</Text>

      <Card className="mb-6">
        <MacroBar label="Calories" consumed={totals.calories} target={targets.calories_target} unit="kcal" />
        <MacroBar
          label="Protein"
          consumed={totals.protein}
          target={targets.protein_target_g}
          color="#10B981"
        />
        <MacroBar label="Carbs" consumed={totals.carbs} target={targets.carbs_target_g} color="#F59E0B" />
        <MacroBar label="Fat" consumed={totals.fat} target={targets.fat_target_g} color="#EF4444" />
      </Card>

      {MEAL_TYPE_ORDER.map((mealType) => {
        const items = mealLogs
          .filter((log) => log.meal_type === mealType)
          .flatMap((log) => log.meal_log_items);

        return (
          <Card key={mealType} className="mb-4">
            <View className="mb-2 flex-row items-center justify-between">
              <Text className="font-semibold text-lg text-ink dark:text-ink-dark">
                {MEAL_TYPE_LABELS[mealType]}
              </Text>
              <Button
                label="Add"
                variant="ghost"
                onPress={() => router.push({ pathname: '/(app)/nutrition/add-food', params: { mealType } })}
              />
            </View>
            {items.length === 0 ? (
              <Text className="text-ink-muted dark:text-ink-muted-dark">No food logged yet</Text>
            ) : (
              items.map((item) => (
                <View key={item.id} className="flex-row items-center justify-between py-1.5">
                  <Text className="flex-1 text-ink dark:text-ink-dark" numberOfLines={1}>
                    {item.food_items.name}
                    {item.quantity !== 1 ? ` ×${item.quantity}` : ''}
                  </Text>
                  <Text className="ml-2 text-ink-muted dark:text-ink-muted-dark">
                    {Math.round(item.food_items.calories * item.quantity)} kcal
                  </Text>
                  <Pressable className="ml-3" onPress={() => removeItem.mutate(item.id)} hitSlop={8}>
                    <Ionicons name="close-circle-outline" size={18} color="#9CA3AF" />
                  </Pressable>
                </View>
              ))
            )}
          </Card>
        );
      })}
    </Screen>
  );
}
