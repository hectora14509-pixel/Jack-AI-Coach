import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';
import { Pressable, Text, View } from 'react-native';

export interface ChoiceOption {
  label: string;
  value: string;
  description?: string;
}

export interface ChoiceGroupProps<TFormValues extends FieldValues> {
  control: Control<TFormValues>;
  name: Path<TFormValues>;
  label: string;
  options: ChoiceOption[];
  multiple?: boolean;
}

export function ChoiceGroup<TFormValues extends FieldValues>({
  control,
  name,
  label,
  options,
  multiple = false,
}: ChoiceGroupProps<TFormValues>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, value }, fieldState: { error } }) => {
        const selected: string[] = multiple ? (value ?? []) : value ? [value] : [];

        const toggle = (optionValue: string) => {
          if (multiple) {
            const next = selected.includes(optionValue)
              ? selected.filter((v) => v !== optionValue)
              : [...selected, optionValue];
            onChange(next);
          } else {
            onChange(optionValue);
          }
        };

        return (
          <View className="mb-4">
            <Text className="mb-1.5 font-medium text-sm text-ink dark:text-ink-dark">{label}</Text>
            <View className="gap-2">
              {options.map((option) => {
                const isSelected = selected.includes(option.value);
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => toggle(option.value)}
                    className={`rounded-2xl border px-4 py-3 ${
                      isSelected
                        ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/30'
                        : 'border-border dark:border-border-dark'
                    }`}
                  >
                    <Text
                      className={`font-medium text-base ${
                        isSelected ? 'text-brand-700 dark:text-brand-300' : 'text-ink dark:text-ink-dark'
                      }`}
                    >
                      {option.label}
                    </Text>
                    {option.description ? (
                      <Text className="mt-0.5 text-ink-muted text-sm dark:text-ink-muted-dark">
                        {option.description}
                      </Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
            {error ? <Text className="mt-1 text-danger-500 text-xs">{error.message}</Text> : null}
          </View>
        );
      }}
    />
  );
}
