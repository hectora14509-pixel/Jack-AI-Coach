import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { useSignUp } from '@/features/auth/hooks/useAuth';
import { signUpSchema, type SignUpInput } from '@/lib/schemas/auth.schema';
import { useOnboardingStore } from '@/store/onboarding.store';

export default function SignUp() {
  const signUp = useSignUp();
  const { ref } = useLocalSearchParams<{ ref?: string }>();
  const updateOnboarding = useOnboardingStore((state) => state.update);

  const { control, handleSubmit } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: '', password: '', fullName: '' },
  });

  useEffect(() => {
    if (ref) {
      updateOnboarding({ referralCode: ref });
    }
  }, [ref, updateOnboarding]);

  const onSubmit = (values: SignUpInput) => {
    signUp.mutate(values);
  };

  if (signUp.isSuccess && !signUp.data.session) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center gap-3 px-4">
          <Text className="text-center font-bold text-2xl text-ink dark:text-ink-dark">Check your email</Text>
          <Text className="text-center text-base text-ink-muted dark:text-ink-muted-dark">
            We sent a confirmation link to finish setting up your account. Once confirmed, come back and sign
            in.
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
        <Text className="mb-1 font-bold text-3xl text-ink dark:text-ink-dark">Meet Jack</Text>
        <Text className="mb-8 text-base text-ink-muted dark:text-ink-muted-dark">
          Your AI personal trainer. Let&apos;s get you set up.
        </Text>

        <TextField control={control} name="fullName" label="Full name" autoComplete="name" />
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
          autoComplete="new-password"
        />

        {signUp.isError ? <Text className="mb-3 text-danger-500 text-sm">{signUp.error.message}</Text> : null}

        <Button
          label="Create account"
          size="lg"
          onPress={handleSubmit(onSubmit)}
          disabled={signUp.isPending}
        />

        <View className="mt-8 flex-row justify-center gap-1">
          <Text className="text-ink-muted dark:text-ink-muted-dark">Already have an account?</Text>
          <Link href="/(auth)/sign-in" className="font-semibold text-brand-600">
            Sign in
          </Link>
        </View>
      </View>
    </Screen>
  );
}
