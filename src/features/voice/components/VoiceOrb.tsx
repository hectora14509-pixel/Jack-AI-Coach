import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

export type VoiceOrbState = 'idle' | 'listening' | 'thinking' | 'speaking';

export interface VoiceOrbProps {
  state: VoiceOrbState;
}

const STATE_COLORS: Record<VoiceOrbState, string> = {
  idle: '#4F46E5',
  listening: '#10B981',
  thinking: '#F59E0B',
  speaking: '#4F46E5',
};

const OUTER_SIZE = 220;
const INNER_SIZE = 140;

export function VoiceOrb({ state }: VoiceOrbProps) {
  const innerScale = useSharedValue(1);
  const outerScale = useSharedValue(1);
  const outerOpacity = useSharedValue(0.2);

  useEffect(() => {
    if (state === 'listening' || state === 'speaking') {
      innerScale.value = withRepeat(
        withSequence(withTiming(1.1, { duration: 500 }), withTiming(1, { duration: 500 })),
        -1,
        true
      );
      outerScale.value = withRepeat(
        withSequence(withTiming(1.3, { duration: 700 }), withTiming(1, { duration: 700 })),
        -1,
        true
      );
      outerOpacity.value = withRepeat(
        withSequence(withTiming(0.35, { duration: 700 }), withTiming(0.15, { duration: 700 })),
        -1,
        true
      );
    } else if (state === 'thinking') {
      innerScale.value = withRepeat(
        withSequence(withTiming(1.05, { duration: 350 }), withTiming(1, { duration: 350 })),
        -1,
        true
      );
      outerScale.value = withTiming(1.1, { duration: 300 });
      outerOpacity.value = withTiming(0.25, { duration: 300 });
    } else {
      innerScale.value = withTiming(1, { duration: 300 });
      outerScale.value = withTiming(1, { duration: 300 });
      outerOpacity.value = withTiming(0.2, { duration: 300 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const innerStyle = useAnimatedStyle(() => ({ transform: [{ scale: innerScale.value }] }));
  const outerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: outerScale.value }],
    opacity: outerOpacity.value,
  }));

  const color = STATE_COLORS[state];

  return (
    <View style={{ width: OUTER_SIZE, height: OUTER_SIZE }} className="items-center justify-center">
      <Animated.View
        style={[
          outerStyle,
          {
            backgroundColor: color,
            position: 'absolute',
            width: OUTER_SIZE,
            height: OUTER_SIZE,
            borderRadius: OUTER_SIZE / 2,
          },
        ]}
      />
      <Animated.View
        style={[
          innerStyle,
          { backgroundColor: color, width: INNER_SIZE, height: INNER_SIZE, borderRadius: INNER_SIZE / 2 },
        ]}
      />
    </View>
  );
}
