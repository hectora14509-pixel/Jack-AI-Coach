import { useEffect, useRef } from 'react';

import { registerForPushNotificationsAsync } from '@/services/notifications/notifications.service';
import { useSessionStore } from '@/store/session.store';

/**
 * Registers the device for push notifications once per login — mirrors
 * Phase 9's usePurchasesSync as an isolated identity-sync concern, kept
 * separate from Phase 1's useSessionListener.
 */
export function usePushNotificationsSync(): void {
  const userId = useSessionStore((state) => state.session?.user.id);
  const registeredUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (userId && registeredUserIdRef.current !== userId) {
      registeredUserIdRef.current = userId;
      registerForPushNotificationsAsync(userId);
    } else if (!userId) {
      registeredUserIdRef.current = null;
    }
  }, [userId]);
}
