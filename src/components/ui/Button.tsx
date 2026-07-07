import { cssInterop } from 'nativewind';
import { forwardRef } from 'react';
import { Pressable, Text, type PressableProps } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

const VARIANT_STYLES = {
  primary: {
    container: 'bg-brand-600 active:bg-brand-700',
    label: 'text-white',
  },
  secondary: {
    container: 'bg-surface dark:bg-surface-dark border border-border dark:border-border-dark',
    label: 'text-ink dark:text-ink-dark',
  },
  ghost: {
    container: 'bg-transparent',
    label: 'text-brand-600',
  },
} as const;

const SIZE_STYLES = {
  md: { container: 'h-12 px-5', label: 'text-base' },
  lg: { container: 'h-14 px-6', label: 'text-lg' },
} as const;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// NativeWind only wires up `className` -> style interop for the exact
// component references it knows about (it registers the plain `Pressable`
// from 'react-native' internally). `Animated.createAnimatedComponent(...)`
// returns a brand new component, so without this it silently drops every
// className-driven style (most critically background color — the button
// still renders, sized and clickable, just visually invisible: white text
// on a transparent background).
cssInterop(AnimatedPressable, { className: 'style' });

export interface ButtonProps extends Omit<PressableProps, 'children'> {
  label: string;
  variant?: keyof typeof VARIANT_STYLES;
  size?: keyof typeof SIZE_STYLES;
  disabled?: boolean;
}

export const Button = forwardRef<React.ElementRef<typeof Pressable>, ButtonProps>(
  ({ label, variant = 'primary', size = 'md', disabled, onPressIn, onPressOut, ...pressableProps }, ref) => {
    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: scale.value }],
    }));

    const variantStyle = VARIANT_STYLES[variant];
    const sizeStyle = SIZE_STYLES[size];

    return (
      <AnimatedPressable
        ref={ref}
        disabled={disabled}
        onPressIn={(event) => {
          scale.value = withTiming(0.97, { duration: 100 });
          onPressIn?.(event);
        }}
        onPressOut={(event) => {
          scale.value = withTiming(1, { duration: 100 });
          onPressOut?.(event);
        }}
        className={`flex-row items-center justify-center rounded-2xl ${sizeStyle.container} ${variantStyle.container} ${
          disabled ? 'opacity-40' : ''
        }`}
        style={animatedStyle}
        {...pressableProps}
      >
        <Text className={`font-semibold ${sizeStyle.label} ${variantStyle.label}`}>{label}</Text>
      </AnimatedPressable>
    );
  }
);

Button.displayName = 'Button';
