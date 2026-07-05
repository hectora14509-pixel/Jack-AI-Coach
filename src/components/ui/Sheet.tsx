import type { PropsWithChildren } from 'react';
import { useEffect, useState } from 'react';
import { Modal, Pressable, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

export interface SheetProps extends PropsWithChildren {
  visible: boolean;
  onClose: () => void;
}

const DISMISS_THRESHOLD = 120;
const DISMISS_VELOCITY = 800;

export function Sheet({ visible, onClose, children }: SheetProps) {
  const { height: screenHeight } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);
  const translateY = useSharedValue(screenHeight);
  const backdropOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      translateY.value = withSpring(0, { damping: 22, stiffness: 220 });
      backdropOpacity.value = withTiming(1, { duration: 200 });
    } else if (mounted) {
      backdropOpacity.value = withTiming(0, { duration: 200 });
      translateY.value = withTiming(screenHeight, { duration: 200 }, (finished) => {
        if (finished) runOnJS(setMounted)(false);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const pan = Gesture.Pan()
    .onUpdate((event) => {
      if (event.translationY > 0) {
        translateY.value = event.translationY;
      }
    })
    .onEnd((event) => {
      if (event.translationY > DISMISS_THRESHOLD || event.velocityY > DISMISS_VELOCITY) {
        translateY.value = withTiming(screenHeight, { duration: 200 });
        runOnJS(onClose)();
      } else {
        translateY.value = withSpring(0, { damping: 22, stiffness: 220 });
      }
    });

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  if (!mounted) {
    return null;
  }

  return (
    <Modal transparent visible={mounted} onRequestClose={onClose} statusBarTranslucent animationType="none">
      <Pressable className="flex-1" onPress={onClose}>
        <Animated.View className="absolute inset-0 bg-black/40" style={backdropStyle} />
      </Pressable>
      <GestureDetector gesture={pan}>
        <Animated.View
          className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-background dark:bg-background-dark"
          style={sheetStyle}
        >
          <SafeAreaView edges={['bottom']}>
            <View className="items-center pt-3">
              <View className="h-1 w-10 rounded-full bg-border dark:bg-border-dark" />
            </View>
            <View className="px-6 pb-6 pt-4">{children}</View>
          </SafeAreaView>
        </Animated.View>
      </GestureDetector>
    </Modal>
  );
}
