import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';

/**
 * Reads the Postgres-mirrored entitlement state (updated only by
 * revenuecat-webhook) rather than calling the RevenueCat SDK directly — this
 * is exactly what the subscriptions table was built for in Phase 0.
 */
export function useSubscription() {
  const userId = useSessionStore((state) => state.session?.user.id);

  const query = useQuery({
    queryKey: ['subscription', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', userId!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!userId,
  });

  const isPremium = query.data?.status === 'active' || query.data?.status === 'trialing';

  return { ...query, isPremium };
}
