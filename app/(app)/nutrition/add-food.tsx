import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { Stepper } from '@/components/ui/Stepper';
import { useAddFoodToMeal } from '@/features/nutrition/hooks/useAddFoodToMeal';
import { useFoodSearch } from '@/features/nutrition/hooks/useFoodSearch';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { Database } from '@/types/database.types';

type MealType = Database['public']['Tables']['meal_logs']['Row']['meal_type'];
type FoodItem = Database['public']['Tables']['food_items']['Row'];

const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snacks',
};

export default function AddFood() {
  const { mealType } = useLocalSearchParams<{ mealType: MealType }>();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query);
  const { data: results, isLoading } = useFoodSearch(debouncedQuery);
  const [selected, setSelected] = useState<FoodItem | null>(null);
  const [servings, setServings] = useState(1);
  const addFood = useAddFoodToMeal();

  const handleAdd = () => {
    if (!selected || !mealType) return;
    addFood.mutate(
      { mealType, foodItemId: selected.id, quantity: servings },
      { onSuccess: () => router.back() }
    );
  };

  return (
    <Screen scroll={false}>
      <View className="mb-4 flex-row items-center gap-3">
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color="#4F46E5" />
        </Pressable>
        <Text className="font-bold text-2xl text-ink dark:text-ink-dark">
          Add to {mealType ? MEAL_TYPE_LABELS[mealType] : 'meal'}
        </Text>
      </View>

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search foods…"
        placeholderTextColor="#9CA3AF"
        autoFocus
        className="mb-4 h-12 rounded-2xl border border-border bg-surface px-4 font-sans text-base text-ink dark:border-border-dark dark:bg-surface-dark dark:text-ink-dark"
      />

      {isLoading ? (
        <ActivityIndicator />
      ) : debouncedQuery.trim().length <= 1 ? (
        <Text className="text-ink-muted dark:text-ink-muted-dark">Start typing to search foods.</Text>
      ) : results?.length === 0 ? (
        <Text className="text-ink-muted dark:text-ink-muted-dark">No foods found.</Text>
      ) : (
        <FlatList
          className="flex-1"
          data={results ?? []}
          keyExtractor={(food) => food.id}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item: food }) => (
            <Pressable
              onPress={() => {
                setSelected(food);
                setServings(1);
              }}
              className="flex-row items-center justify-between border-b border-border py-3 dark:border-border-dark"
            >
              <View className="flex-1 pr-3">
                <Text className="font-medium text-ink dark:text-ink-dark" numberOfLines={1}>
                  {food.name}
                </Text>
                <Text className="text-ink-muted text-sm dark:text-ink-muted-dark">
                  Per {food.serving_size_qty} {food.serving_size_unit}
                </Text>
              </View>
              <Text className="text-ink-muted dark:text-ink-muted-dark">{food.calories} kcal</Text>
            </Pressable>
          )}
        />
      )}

      <Link href="/(app)/nutrition/new-food" className="mt-4 text-center text-brand-600">
        Can&apos;t find it? Create a custom food
      </Link>

      <Sheet visible={!!selected} onClose={() => setSelected(null)}>
        {selected ? (
          <>
            <Text className="mb-1 font-bold text-xl text-ink dark:text-ink-dark">{selected.name}</Text>
            <Text className="mb-6 text-base text-ink-muted dark:text-ink-muted-dark">
              {Math.round(selected.calories * servings)} kcal · {Math.round(selected.protein_g * servings)}g
              protein
            </Text>
            <View className="mb-6 items-center">
              <Stepper
                label={`Servings (${selected.serving_size_qty} ${selected.serving_size_unit} each)`}
                value={servings}
                onChange={setServings}
                min={0.5}
                max={20}
                step={0.5}
              />
            </View>
            <Button label="Add to meal" onPress={handleAdd} disabled={addFood.isPending} />
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
