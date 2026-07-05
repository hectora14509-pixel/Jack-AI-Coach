import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { PURCHASES_ERROR_CODE, type PurchasesError, type PurchasesPackage } from 'react-native-purchases';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { PackageCard } from '@/features/premium/components/PackageCard';
import { useOfferings } from '@/features/premium/hooks/useOfferings';
import { usePurchasePackage } from '@/features/premium/hooks/usePurchasePackage';
import { useRestorePurchases } from '@/features/premium/hooks/useRestorePurchases';
import { useSubscription } from '@/features/premium/hooks/useSubscription';

const BENEFITS = [
  'Unlimited text and voice conversations with Jack',
  'Adaptive plans that evolve with your progress',
  'Jack remembers everything about your training',
];

const POLL_ATTEMPTS = 4;
const POLL_INTERVAL_MS = 2000;

export default function Paywall() {
  const { data: packages, isLoading: isOfferingsLoading } = useOfferings();
  const { refetch: refetchSubscription } = useSubscription();
  const purchase = usePurchasePackage();
  const restore = useRestorePurchases();

  const [selectedPackage, setSelectedPackage] = useState<PurchasesPackage | null>(null);
  const [isFinalizing, setIsFinalizing] = useState(false);

  useEffect(() => {
    if (!selectedPackage && packages && packages.length > 0) {
      setSelectedPackage(packages[0]!);
    }
  }, [packages, selectedPackage]);

  const waitForEntitlement = async () => {
    setIsFinalizing(true);
    for (let attempt = 0; attempt < POLL_ATTEMPTS; attempt += 1) {
      const { data } = await refetchSubscription();
      if (data?.status === 'active' || data?.status === 'trialing') break;
      await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
    }
    setIsFinalizing(false);
    router.back();
  };

  const handlePurchase = () => {
    if (!selectedPackage) return;
    purchase.mutate(selectedPackage, {
      onSuccess: () => waitForEntitlement(),
      onError: (error) => {
        if ((error as unknown as PurchasesError)?.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR) {
          purchase.reset();
        }
      },
    });
  };

  const handleRestore = () => {
    restore.mutate(undefined, { onSuccess: () => waitForEntitlement() });
  };

  const isBusy = purchase.isPending || restore.isPending || isFinalizing;

  return (
    <Screen>
      <View className="mb-6 flex-row items-center justify-between">
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="close" size={24} color="#4F46E5" />
        </Pressable>
      </View>

      <Text className="mb-2 font-bold text-3xl text-ink dark:text-ink-dark">Unlock Jack</Text>
      <Text className="mb-6 text-base text-ink-muted dark:text-ink-muted-dark">
        Your full AI coach — text, voice, and a plan that adapts to you.
      </Text>

      <View className="mb-6">
        {BENEFITS.map((benefit) => (
          <View key={benefit} className="mb-2 flex-row items-start gap-2">
            <Ionicons name="checkmark-circle" size={18} color="#10B981" style={{ marginTop: 2 }} />
            <Text className="flex-1 text-ink dark:text-ink-dark">{benefit}</Text>
          </View>
        ))}
      </View>

      {isOfferingsLoading ? (
        <ActivityIndicator />
      ) : !packages || packages.length === 0 ? (
        <Text className="text-ink-muted dark:text-ink-muted-dark">
          Plans aren&apos;t available right now — please try again shortly.
        </Text>
      ) : (
        packages.map((pkg) => (
          <PackageCard
            key={pkg.identifier}
            pkg={pkg}
            selected={selectedPackage?.identifier === pkg.identifier}
            onSelect={() => setSelectedPackage(pkg)}
          />
        ))
      )}

      {purchase.isError ? (
        <Text className="mb-3 text-danger-500 text-sm">{purchase.error.message}</Text>
      ) : null}

      <View className="mt-4">
        <Button
          label={isFinalizing ? 'Finishing up…' : 'Continue'}
          size="lg"
          onPress={handlePurchase}
          disabled={!selectedPackage || isBusy}
        />
      </View>

      <View className="mt-3">
        <Button label="Restore purchases" variant="ghost" onPress={handleRestore} disabled={isBusy} />
      </View>
    </Screen>
  );
}
