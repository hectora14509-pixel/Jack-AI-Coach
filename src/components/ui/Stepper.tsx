import { Pressable, Text, View } from 'react-native';

export interface StepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
}

export function Stepper({ value, onChange, min = 0, max = 999, step = 1, label }: StepperProps) {
  return (
    <View className="items-center">
      {label ? <Text className="mb-1 text-ink-muted text-xs dark:text-ink-muted-dark">{label}</Text> : null}
      <View className="flex-row items-center gap-4">
        <Pressable
          onPress={() => onChange(Math.max(min, value - step))}
          className="h-10 w-10 items-center justify-center rounded-full border border-border bg-surface dark:border-border-dark dark:bg-surface-dark"
        >
          <Text className="font-bold text-lg text-ink dark:text-ink-dark">−</Text>
        </Pressable>
        <Text className="w-12 text-center font-bold text-2xl text-ink dark:text-ink-dark">{value}</Text>
        <Pressable
          onPress={() => onChange(Math.min(max, value + step))}
          className="h-10 w-10 items-center justify-center rounded-full border border-border bg-surface dark:border-border-dark dark:bg-surface-dark"
        >
          <Text className="font-bold text-lg text-ink dark:text-ink-dark">+</Text>
        </Pressable>
      </View>
    </View>
  );
}
