import { Redirect } from 'expo-router';

import { useAuthGate } from '@/features/auth/hooks/useAuthGate';

export default function Index() {
  const { status } = useAuthGate();

  switch (status) {
    case 'unauthenticated':
      return <Redirect href="/(auth)/sign-in" />;
    case 'onboarding':
      return <Redirect href="/(onboarding)/about-you" />;
    case 'ready':
      return <Redirect href="/(app)/(tabs)/dashboard" />;
    default:
      return null;
  }
}
