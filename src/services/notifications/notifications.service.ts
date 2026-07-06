import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { supabase } from '@/services/supabase/client';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function getProjectId(): string | undefined {
  return Constants.expoConfig?.extra?.eas?.projectId;
}

/**
 * Requests permission, registers the device for Expo push notifications, and
 * upserts the token into `push_tokens`. Best-effort and silent on failure —
 * simulators, denied permissions, and a missing EAS project ID (until `eas
 * init` is run) are all expected states, not errors worth surfacing to the
 * user.
 */
export async function registerForPushNotificationsAsync(userId: string): Promise<void> {
  if (!Device.isDevice) {
    console.warn('Push notifications require a physical device — skipping registration.');
    return;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Default',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') {
    console.warn('Notification permission was not granted.');
    return;
  }

  const projectId = getProjectId();
  if (!projectId) {
    console.warn('No EAS project ID configured — push token registration skipped.');
    return;
  }

  try {
    const { data: expoPushToken } = await Notifications.getExpoPushTokenAsync({ projectId });
    const { error } = await supabase.from('push_tokens').upsert(
      {
        user_id: userId,
        expo_push_token: expoPushToken,
        device_type: Platform.OS === 'ios' ? 'ios' : 'android',
      },
      { onConflict: 'user_id,expo_push_token' }
    );
    if (error) throw error;
  } catch (error) {
    console.error('Failed to register for push notifications', error);
  }
}
