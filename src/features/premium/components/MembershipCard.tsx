import { router } from 'expo-router';
import { Linking, Platform, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useRestorePurchases } from '@/features/premium/hooks/useRestorePurchases';
import { useSubscription } from '@/features/premium/hooks/useSubscription';

const MANAGE_SUBSCRIPTION_URL =
  Platform.OS === 'ios'
    ? 'https://apps.apple.com/account/subscriptions'
    : 'https://play.google.com/store/account/subscriptions';

const STATUS_LABELS: Record<string, string> = {
  active: 'Active',
  trialing: 'Trial',
  expired: 'Expired',
  cancelled: 'Cancelled',
  billing_issue: 'Billing issue',
};

export function MembershipCard() {
  const { data: subscription, isPremium } = useSubscription();
  const restore = useRestorePurchases();

  const statusLabel = subscription ? (STATUS_LABELS[subscription.status] ?? subscription.status) : undefined;
  const renewalDate = subscription?.current_period_end
    ? new Date(subscription.current_period_end).toLocaleDateString(undefined, {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : undefined;

  return (
    <Card className="mb-4">
      <Text className="mb-3 font-semibold text-lg text-ink dark:text-ink-dark">Membership</Text>

      <View className="mb-4 flex-row justify-between py-1">
        <Text className="text-ink-muted dark:text-ink-muted-dark">Status</Text>
        <Text className="font-medium text-ink dark:text-ink-dark">
          {isPremium ? 'Jack Premium' : (statusLabel ?? 'Free')}
        </Text>
      </View>

      {renewalDate ? (
        <View className="mb-4 flex-row justify-between py-1">
          <Text className="text-ink-muted dark:text-ink-muted-dark">
            {subscription?.will_renew ? 'Renews on' : 'Expires on'}
          </Text>
          <Text className="font-medium text-ink dark:text-ink-dark">{renewalDate}</Text>
        </View>
      ) : null}

      {isPremium ? (
        <Button
          label="Manage subscription"
          variant="secondary"
          onPress={() => Linking.openURL(MANAGE_SUBSCRIPTION_URL)}
        />
      ) : (
        <Button label="Unlock Jack Premium" onPress={() => router.push('/(app)/premium/paywall')} />
      )}

      <View className="mt-3">
        <Button
          label={restore.isPending ? 'Restoring…' : 'Restore purchases'}
          variant="ghost"
          onPress={() => restore.mutate()}
          disabled={restore.isPending}
        />
      </View>

      {restore.isError ? <Text className="mt-2 text-danger-500 text-sm">{restore.error.message}</Text> : null}
    </Card>
  );
}
