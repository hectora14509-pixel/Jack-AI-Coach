import { Pressable, Text, View } from 'react-native';

export interface ScaleSelectorProps {
  label: string;
  value: number | null;
  onChange: (value: number) => void;
  max?: number;
}

export function ScaleSelector({ label, value, onChange, max = 5 }: ScaleSelectorProps) {
  const options = Array.from({ length: max }, (_, i) => i + 1);

  return (
    <View className="mb-4">
      <Text className="mb-2 font-medium text-sm text-ink dark:text-ink-dark">{label}</Text>
      <View className="flex-row gap-2">
        {options.map((option) => (
          <Pressable
            key={option}
            onPress={() => onChange(option)}
            className={`h-11 flex-1 items-center justify-center rounded-xl border ${
              value === option
                ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/30'
                : 'border-border dark:border-border-dark'
            }`}
          >
            <Text
              className={`font-semibold ${
                value === option ? 'text-brand-700 dark:text-brand-300' : 'text-ink dark:text-ink-dark'
              }`}
            >
              {option}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
