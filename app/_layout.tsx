import '../global.css';

import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useSessionListener } from '@/features/auth/hooks/useSessionListener';
import { useNotificationResponseRouter } from '@/features/notifications/hooks/useNotificationResponseRouter';
import { usePushNotificationsSync } from '@/features/notifications/hooks/usePushNotificationsSync';
import { usePurchasesSync } from '@/features/premium/hooks/usePurchasesSync';
import { queryClient } from '@/lib/queryClient';
import { useSessionStore } from '@/store/session.store';

SplashScreen.preventAutoHideAsync();

function RootLayoutNav() {
  useSessionListener();
  usePurchasesSync();
  usePushNotificationsSync();
  useNotificationResponseRouter();

  const isInitialized = useSessionStore((state) => state.isInitialized);
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  const isReady = (fontsLoaded || fontError) && isInitialized;

  useEffect(() => {
    if (isReady) {
      SplashScreen.hideAsync();
    }
  }, [isReady]);

  if (!isReady) {
    return null;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <RootLayoutNav />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
