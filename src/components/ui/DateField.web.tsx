import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';
import { Text, View } from 'react-native';

export interface DateFieldProps<TFormValues extends FieldValues> {
  control: Control<TFormValues>;
  name: Path<TFormValues>;
  label: string;
  maximumDate?: Date;
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

// @react-native-community/datetimepicker renders nothing on web (no web
// implementation), which silently blocks any form using DateField in a
// browser. This platform-specific file (auto-selected by the bundler for
// web builds) swaps in a native HTML date input while keeping the same
// label/box styling and the same ISO-date-string field value as the
// native version, so the rest of the app is unaffected.
export function DateField<TFormValues extends FieldValues>({
  control,
  name,
  label,
  maximumDate,
}: DateFieldProps<TFormValues>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, value }, fieldState: { error } }) => {
        const dateValue: Date | undefined = value ? new Date(value) : undefined;

        return (
          <View className="mb-4">
            <Text className="mb-1.5 font-medium text-sm text-ink dark:text-ink-dark">{label}</Text>
            <View
              className={`h-12 justify-center rounded-2xl border px-4 ${
                error ? 'border-danger-500' : 'border-border dark:border-border-dark'
              }`}
            >
              <input
                type="date"
                value={dateValue ? toIsoDate(dateValue) : ''}
                max={maximumDate ? toIsoDate(maximumDate) : undefined}
                onChange={(event) => {
                  const nextValue = event.target.value;
                  onChange(nextValue ? nextValue : undefined);
                }}
                style={{
                  border: 'none',
                  outline: 'none',
                  background: 'transparent',
                  width: '100%',
                  height: '100%',
                  fontFamily: 'inherit',
                  fontSize: 16,
                  color: 'inherit',
                }}
              />
            </View>
            {error ? <Text className="mt-1 text-danger-500 text-xs">{error.message}</Text> : null}
          </View>
        );
      }}
    />
  );
}
