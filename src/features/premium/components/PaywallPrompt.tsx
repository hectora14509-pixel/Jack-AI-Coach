import { router } from 'expo-router';

import { EmptyState } from '@/components/ui/EmptyState';

export interface PaywallPromptProps {
  title: string;
  description: string;
}

export function PaywallPrompt({ title, description }: PaywallPromptProps) {
  return (
    <EmptyState
      icon="sparkles-outline"
      title={title}
      description={description}
      actionLabel="Unlock Jack"
      onAction={() => router.push('/(app)/premium/paywall')}
    />
  );
}
