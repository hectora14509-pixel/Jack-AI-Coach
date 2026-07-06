import '../global.css';

import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ErrorBoundary } from '@/components/ErrorBoundary';
import { OfflineBanner } from '@/components/OfflineBanner';
import { useSessionListener } from '@/features/auth/hooks/useSessionListener';
import { useNotificationResponseRouter } from '@/features/notifications/hooks/useNotificationResponseRouter';
import { usePushNotificationsSync } from '@/features/notifications/hooks/usePushNotificationsSync';
import { usePurchasesSync } from '@/features/premium/hooks/usePurchasesSync';
import { queryClient } from '@/lib/queryClient';
import { QUERY_PERSISTER_MAX_AGE, queryPersister } from '@/lib/queryPersister';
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

  return (
    <View style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false }} />
      <OfflineBanner />
    </View>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <PersistQueryClientProvider
            client={queryClient}
            persistOptions={{ persister: queryPersister, maxAge: QUERY_PERSISTER_MAX_AGE }}
          >
            <RootLayoutNav />
          </PersistQueryClientProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
