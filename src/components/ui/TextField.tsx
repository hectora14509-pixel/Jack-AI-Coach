import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';
import { Text, TextInput, View, type TextInputProps } from 'react-native';

export interface TextFieldProps<TFormValues extends FieldValues> extends Omit<TextInputProps, 'style'> {
  control: Control<TFormValues>;
  name: Path<TFormValues>;
  label: string;
}

export function TextField<TFormValues extends FieldValues>({
  control,
  name,
  label,
  ...inputProps
}: TextFieldProps<TFormValues>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
        <View className="mb-4">
          <Text className="mb-1.5 font-medium text-sm text-ink dark:text-ink-dark">{label}</Text>
          <TextInput
            className={`h-12 rounded-2xl border px-4 font-sans text-base text-ink dark:text-ink-dark ${
              error ? 'border-danger-500' : 'border-border dark:border-border-dark'
            }`}
            placeholderTextColor="#9CA3AF"
            onBlur={onBlur}
            onChangeText={onChange}
            value={value !== undefined && value !== null ? String(value) : ''}
            {...inputProps}
          />
          {error ? <Text className="mt-1 text-danger-500 text-xs">{error.message}</Text> : null}
        </View>
      )}
    />
  );
}
