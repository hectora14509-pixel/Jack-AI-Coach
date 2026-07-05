import { Redirect, Stack } from 'expo-router';

import { useAuthGate } from '@/features/auth/hooks/useAuthGate';

export default function AuthLayout() {
  const { status } = useAuthGate();

  if (status === 'ready') {
    return <Redirect href="/(app)/(tabs)/dashboard" />;
  }
  if (status === 'onboarding') {
    return <Redirect href="/(onboarding)/about-you" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
