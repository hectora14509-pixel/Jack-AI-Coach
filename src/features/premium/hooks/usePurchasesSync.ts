import { useEffect, useRef } from 'react';

import { configurePurchases, loginPurchases, logoutPurchases } from '@/services/purchases/purchases.service';
import { useSessionStore } from '@/store/session.store';

/**
 * Keeps RevenueCat's identity in lockstep with the Supabase session —
 * intentionally separate from Phase 1's useSessionListener (which only
 * tracks auth state) rather than folded into it, so that hook stays
 * untouched and this concern can be reasoned about on its own.
 */
export function usePurchasesSync(): void {
  const userId = useSessionStore((state) => state.session?.user.id);
  const configuredUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (userId && configuredUserIdRef.current !== userId) {
      if (configuredUserIdRef.current === null) {
        configurePurchases(userId);
      } else {
        loginPurchases(userId);
      }
      configuredUserIdRef.current = userId;
    } else if (!userId && configuredUserIdRef.current !== null) {
      logoutPurchases();
      configuredUserIdRef.current = null;
    }
  }, [userId]);
}
