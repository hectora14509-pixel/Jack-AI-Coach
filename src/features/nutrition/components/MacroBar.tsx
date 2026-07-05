import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

export interface MacroBarProps {
  label: string;
  consumed: number;
  target: number;
  unit?: string;
  color?: string;
}

export function MacroBar({ label, consumed, target, unit = 'g', color = '#4F46E5' }: MacroBarProps) {
  const progress = useSharedValue(0);
  const ratio = target > 0 ? Math.min(1, consumed / target) : 0;

  useEffect(() => {
    progress.value = withTiming(ratio, { duration: 400 });
  }, [progress, ratio]);

  const barStyle = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  return (
    <View className="mb-3">
      <View className="mb-1 flex-row justify-between">
        <Text className="font-medium text-ink dark:text-ink-dark">{label}</Text>
        <Text className="text-ink-muted dark:text-ink-muted-dark">
          {Math.round(consumed)} / {Math.round(target)} {unit}
        </Text>
      </View>
      <View className="h-2 overflow-hidden rounded-full bg-surface dark:bg-surface-dark">
        <Animated.View className="h-full rounded-full" style={[barStyle, { backgroundColor: color }]} />
      </View>
    </View>
  );
}
