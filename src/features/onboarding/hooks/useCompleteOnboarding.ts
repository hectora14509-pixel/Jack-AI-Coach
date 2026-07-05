import { useMutation, useQueryClient } from '@tanstack/react-query';

import { completeOnboarding } from '@/services/onboarding/onboarding.service';
import { useSessionStore } from '@/store/session.store';

export function useCompleteOnboarding() {
  const queryClient = useQueryClient();
  const userId = useSessionStore((state) => state.session?.user.id);

  return useMutation({
    mutationFn: completeOnboarding,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile', userId] });
    },
  });
}
