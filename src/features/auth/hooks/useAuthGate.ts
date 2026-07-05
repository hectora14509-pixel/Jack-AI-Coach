import { useProfile } from '@/features/profile/hooks/useProfile';
import { useSessionStore } from '@/store/session.store';

export type AuthGateStatus = 'loading' | 'unauthenticated' | 'onboarding' | 'ready';

export function useAuthGate() {
  const session = useSessionStore((state) => state.session);
  const isInitialized = useSessionStore((state) => state.isInitialized);
  const { data: profile, isLoading: isProfileLoading, isFetched } = useProfile();

  if (!isInitialized) {
    return { status: 'loading' as AuthGateStatus, profile: undefined };
  }
  if (!session) {
    return { status: 'unauthenticated' as AuthGateStatus, profile: undefined };
  }
  if (isProfileLoading || !isFetched) {
    return { status: 'loading' as AuthGateStatus, profile: undefined };
  }
  if (!profile?.onboarding_completed) {
    return { status: 'onboarding' as AuthGateStatus, profile };
  }
  return { status: 'ready' as AuthGateStatus, profile };
}
