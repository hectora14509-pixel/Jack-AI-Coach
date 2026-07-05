import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { useDeleteMemory } from '@/features/coach/hooks/useDeleteMemory';
import { useMemories } from '@/features/coach/hooks/useMemories';
import type { Database } from '@/types/database.types';

type AiMemoryRow = Database['public']['Tables']['ai_memory']['Row'];

const MEMORY_TYPE_LABELS: Record<string, string> = {
  injury: 'Injuries & limitations',
  preference: 'Preferences',
  favorite_exercise: 'Favorite exercises',
  disliked_exercise: 'Disliked exercises',
  motivation: 'Motivation',
  achievement: 'Achievements',
  recurring_question: 'Recurring questions',
  general: 'General',
};

export default function Memories() {
  const { data: memories, isLoading } = useMemories();
  const deleteMemory = useDeleteMemory();
  const [pendingDelete, setPendingDelete] = useState<AiMemoryRow | null>(null);

  const grouped = useMemo(() => {
    const map = new Map<string, AiMemoryRow[]>();
    for (const memory of memories ?? []) {
      const list = map.get(memory.memory_type) ?? [];
      list.push(memory);
      map.set(memory.memory_type, list);
    }
    return Array.from(map.entries());
  }, [memories]);

  return (
    <Screen scroll={!isLoading && !!memories?.length}>
      <View className="mb-6 flex-row items-center gap-3">
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color="#4F46E5" />
        </Pressable>
        <Text className="font-bold text-2xl text-ink dark:text-ink-dark">What Jack knows</Text>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      ) : !memories?.length ? (
        <EmptyState
          icon="sparkles-outline"
          title="Nothing yet"
          description="As you talk with Jack, things worth remembering — injuries, preferences, what motivates you — will show up here."
        />
      ) : (
        grouped.map(([type, items]) => (
          <View key={type} className="mb-6">
            <Text className="mb-2 font-semibold text-ink-muted text-sm uppercase tracking-wide dark:text-ink-muted-dark">
              {MEMORY_TYPE_LABELS[type] ?? type}
            </Text>
            <Card>
              {items.map((memory, index) => (
                <View
                  key={memory.id}
                  className={`flex-row items-start justify-between py-2 ${
                    index === items.length - 1 ? '' : 'border-b border-border dark:border-border-dark'
                  }`}
                >
                  <Text className="flex-1 pr-3 text-ink dark:text-ink-dark">{memory.content}</Text>
                  <Pressable onPress={() => setPendingDelete(memory)} hitSlop={8}>
                    <Ionicons name="trash-outline" size={18} color="#9CA3AF" />
                  </Pressable>
                </View>
              ))}
            </Card>
          </View>
        ))
      )}

      <Sheet visible={!!pendingDelete} onClose={() => setPendingDelete(null)}>
        <Text className="mb-1 font-bold text-xl text-ink dark:text-ink-dark">Forget this?</Text>
        <Text className="mb-6 text-base text-ink-muted dark:text-ink-muted-dark">
          {pendingDelete?.content}
        </Text>
        <Button
          label="Forget"
          onPress={() => {
            if (pendingDelete) deleteMemory.mutate(pendingDelete.id);
            setPendingDelete(null);
          }}
        />
        <View className="mt-3">
          <Button label="Cancel" variant="ghost" onPress={() => setPendingDelete(null)} />
        </View>
      </Sheet>
    </Screen>
  );
}
