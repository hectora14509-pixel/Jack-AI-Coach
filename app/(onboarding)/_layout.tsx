import { Redirect, Stack } from 'expo-router';

import { useAuthGate } from '@/features/auth/hooks/useAuthGate';

export default function OnboardingLayout() {
  const { status } = useAuthGate();

  if (status === 'unauthenticated') {
    return <Redirect href="/(auth)/sign-in" />;
  }
  if (status === 'ready') {
    return <Redirect href="/(app)/(tabs)/dashboard" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
