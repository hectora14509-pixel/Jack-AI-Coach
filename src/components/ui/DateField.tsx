import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';
import { Platform, Pressable, Text, View } from 'react-native';

export interface DateFieldProps<TFormValues extends FieldValues> {
  control: Control<TFormValues>;
  name: Path<TFormValues>;
  label: string;
  maximumDate?: Date;
}

export function DateField<TFormValues extends FieldValues>({
  control,
  name,
  label,
  maximumDate,
}: DateFieldProps<TFormValues>) {
  const [showPicker, setShowPicker] = useState(false);

  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, value }, fieldState: { error } }) => {
        const dateValue: Date | undefined = value ? new Date(value) : undefined;

        const handleChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
          if (Platform.OS === 'android') {
            setShowPicker(false);
          }
          if (event.type === 'set' && selectedDate) {
            onChange(selectedDate.toISOString().split('T')[0]);
          }
        };

        return (
          <View className="mb-4">
            <Text className="mb-1.5 font-medium text-sm text-ink dark:text-ink-dark">{label}</Text>
            <Pressable
              onPress={() => setShowPicker(true)}
              className={`h-12 justify-center rounded-2xl border px-4 ${
                error ? 'border-danger-500' : 'border-border dark:border-border-dark'
              }`}
            >
              <Text className="font-sans text-base text-ink dark:text-ink-dark">
                {dateValue ? dateValue.toLocaleDateString() : 'Select date'}
              </Text>
            </Pressable>
            {error ? <Text className="mt-1 text-danger-500 text-xs">{error.message}</Text> : null}
            {showPicker ? (
              <View className="mt-2">
                <DateTimePicker
                  value={dateValue ?? new Date(2000, 0, 1)}
                  mode="date"
                  maximumDate={maximumDate}
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={handleChange}
                />
                {Platform.OS === 'ios' ? (
                  <Pressable onPress={() => setShowPicker(false)} className="mt-2 self-end">
                    <Text className="font-semibold text-brand-600">Done</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>
        );
      }}
    />
  );
}
