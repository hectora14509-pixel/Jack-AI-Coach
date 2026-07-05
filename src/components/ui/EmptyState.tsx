import Ionicons from '@expo/vector-icons/Ionicons';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';

export interface EmptyStateProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon, title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center gap-2 px-8">
      <View className="mb-2 h-16 w-16 items-center justify-center rounded-full bg-brand-50 dark:bg-brand-900/30">
        <Ionicons name={icon} size={28} color="#4F46E5" />
      </View>
      <Text className="text-center font-semibold text-xl text-ink dark:text-ink-dark">{title}</Text>
      <Text className="text-center text-base text-ink-muted dark:text-ink-muted-dark">{description}</Text>
      {actionLabel && onAction ? (
        <View className="mt-6 w-full max-w-xs">
          <Button label={actionLabel} variant="secondary" onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}
