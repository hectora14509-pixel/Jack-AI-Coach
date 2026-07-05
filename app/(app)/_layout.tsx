import { Redirect, Stack } from 'expo-router';

import { useAuthGate } from '@/features/auth/hooks/useAuthGate';

export default function AppLayout() {
  const { status } = useAuthGate();

  if (status === 'unauthenticated') {
    return <Redirect href="/(auth)/sign-in" />;
  }
  if (status === 'onboarding') {
    return <Redirect href="/(onboarding)/about-you" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
