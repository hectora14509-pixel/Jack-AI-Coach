import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';

export interface RestTimerProps {
  seconds: number;
  onComplete: () => void;
  onSkip: () => void;
}

export function RestTimer({ seconds, onComplete, onSkip }: RestTimerProps) {
  const [remaining, setRemaining] = useState(seconds);
  const progress = useSharedValue(1);

  useEffect(() => {
    setRemaining(seconds);
    progress.value = 1;
    progress.value = withTiming(0, { duration: seconds * 1000, easing: Easing.linear });

    const interval = setInterval(() => {
      setRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds]);

  useEffect(() => {
    if (remaining === 0) {
      onComplete();
    }
  }, [remaining, onComplete]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  return (
    <View className="items-center">
      <Text className="mb-2 font-semibold text-ink-muted dark:text-ink-muted-dark">Rest</Text>
      <Text className="mb-4 font-bold text-5xl text-ink dark:text-ink-dark">{remaining}s</Text>
      <View className="h-2 w-full overflow-hidden rounded-full bg-surface dark:bg-surface-dark">
        <Animated.View className="h-full rounded-full bg-brand-600" style={barStyle} />
      </View>
      <View className="mt-4">
        <Button label="Skip rest" variant="ghost" onPress={onSkip} />
      </View>
    </View>
  );
}
