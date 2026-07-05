import { useQuery } from '@tanstack/react-query';

import { getOfferings } from '@/services/purchases/purchases.service';

export function useOfferings() {
  return useQuery({
    queryKey: ['revenuecat-offerings'],
    queryFn: async () => {
      const offerings = await getOfferings();
      return offerings.current?.availablePackages ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });
}
