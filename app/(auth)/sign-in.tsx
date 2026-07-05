import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { useForm } from 'react-hook-form';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { useSignIn } from '@/features/auth/hooks/useAuth';
import { signInSchema, type SignInInput } from '@/lib/schemas/auth.schema';

export default function SignIn() {
  const signIn = useSignIn();
  const { control, handleSubmit } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = (values: SignInInput) => {
    signIn.mutate(values);
  };

  return (
    <Screen>
      <View className="flex-1 justify-center">
        <Text className="mb-1 font-bold text-3xl text-ink dark:text-ink-dark">Welcome back</Text>
        <Text className="mb-8 text-base text-ink-muted dark:text-ink-muted-dark">
          Jack&apos;s been waiting for you.
        </Text>

        <TextField
          control={control}
          name="email"
          label="Email"
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
        />
        <TextField
          control={control}
          name="password"
          label="Password"
          secureTextEntry
          autoComplete="current-password"
        />

        {signIn.isError ? <Text className="mb-3 text-danger-500 text-sm">{signIn.error.message}</Text> : null}

        <Button label="Sign in" size="lg" onPress={handleSubmit(onSubmit)} disabled={signIn.isPending} />

        <Link href="/(auth)/forgot-password" className="mt-4 text-center text-brand-600">
          Forgot password?
        </Link>

        <View className="mt-8 flex-row justify-center gap-1">
          <Text className="text-ink-muted dark:text-ink-muted-dark">New here?</Text>
          <Link href="/(auth)/sign-up" className="font-semibold text-brand-600">
            Create an account
          </Link>
        </View>
      </View>
    </Screen>
  );
}
