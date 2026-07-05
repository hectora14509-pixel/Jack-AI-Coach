import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { useForm } from 'react-hook-form';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { useForgotPassword } from '@/features/auth/hooks/useAuth';
import { forgotPasswordSchema, type ForgotPasswordInput } from '@/lib/schemas/auth.schema';

export default function ForgotPassword() {
  const forgotPassword = useForgotPassword();
  const { control, handleSubmit } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = (values: ForgotPasswordInput) => {
    forgotPassword.mutate(values);
  };

  if (forgotPassword.isSuccess) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center gap-3 px-4">
          <Text className="text-center font-bold text-2xl text-ink dark:text-ink-dark">Check your email</Text>
          <Text className="text-center text-base text-ink-muted dark:text-ink-muted-dark">
            If an account exists for that email, we sent a link to reset your password.
          </Text>
          <Link href="/(auth)/sign-in" className="mt-4 font-semibold text-brand-600">
            Back to sign in
          </Link>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <View className="flex-1 justify-center">
        <Text className="mb-1 font-bold text-3xl text-ink dark:text-ink-dark">Reset password</Text>
        <Text className="mb-8 text-base text-ink-muted dark:text-ink-muted-dark">
          Enter your email and we&apos;ll send you a reset link.
        </Text>

        <TextField
          control={control}
          name="email"
          label="Email"
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
        />

        {forgotPassword.isError ? (
          <Text className="mb-3 text-danger-500 text-sm">{forgotPassword.error.message}</Text>
        ) : null}

        <Button
          label="Send reset link"
          size="lg"
          onPress={handleSubmit(onSubmit)}
          disabled={forgotPassword.isPending}
        />

        <Link href="/(auth)/sign-in" className="mt-6 text-center text-brand-600">
          Back to sign in
        </Link>
      </View>
    </Screen>
  );
}
