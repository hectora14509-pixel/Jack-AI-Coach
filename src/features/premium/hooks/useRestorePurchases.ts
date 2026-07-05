import { useMutation, useQueryClient } from '@tanstack/react-query';

import { restorePurchases } from '@/services/purchases/purchases.service';
import { useSessionStore } from '@/store/session.store';

export function useRestorePurchases() {
  const userId = useSessionStore((state) => state.session?.user.id);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => restorePurchases(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscription', userId] });
    },
  });
}
