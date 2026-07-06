import NetInfo from '@react-native-community/netinfo';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * A thin persistent bar, not a dismissible toast — reads keep working from
 * the React Query cache while offline, but mutations will fail, so the user
 * should always be able to tell why. Absolutely positioned over the top of
 * whatever screen is active rather than pushed into normal layout flow, so
 * it doesn't double up with each screen's own top safe-area padding.
 */
export function OfflineBanner() {
  const netInfo = NetInfo.useNetInfo();
  const insets = useSafeAreaInsets();
  const isOffline = netInfo.isConnected === false;

  if (!isOffline) return null;

  return (
    <View
      className="absolute inset-x-0 top-0 z-50 bg-warning-500"
      style={{ paddingTop: insets.top }}
      pointerEvents="none"
    >
      <Text className="py-2 text-center font-medium text-sm text-white">
        You&apos;re offline — showing saved data, some features are limited.
      </Text>
    </View>
  );
}
