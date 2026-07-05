import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Share, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { useReferralCode } from '@/features/growth/hooks/useReferralCode';
import { useReferrals } from '@/features/growth/hooks/useReferrals';

export default function Referrals() {
  const { data: referralCode, isLoading: isCodeLoading } = useReferralCode();
  const { data: referrals, isLoading: isReferralsLoading } = useReferrals();
  const [copied, setCopied] = useState(false);

  const pendingCount = referrals?.filter((referral) => referral.status === 'pending').length ?? 0;
  const rewardedCount = referrals?.filter((referral) => referral.status === 'rewarded').length ?? 0;

  const handleCopy = async () => {
    if (!referralCode) return;
    await Clipboard.setStringAsync(referralCode.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (!referralCode) return;
    await Share.share({
      message: `Train with Jack, my AI personal trainer — use my code ${referralCode.code} when you sign up.`,
    });
  };

  return (
    <Screen>
      <View className="mb-6 flex-row items-center">
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color="#4F46E5" />
        </Pressable>
      </View>

      <Text className="mb-2 font-bold text-3xl text-ink dark:text-ink-dark">Invite friends</Text>
      <Text className="mb-6 text-base text-ink-muted dark:text-ink-muted-dark">
        Share your code — when a friend you invite subscribes to Jack Premium, you unlock a reward.
      </Text>

      <Card className="mb-4 items-center">
        {isCodeLoading ? (
          <ActivityIndicator />
        ) : (
          <>
            <Text className="text-ink-muted text-sm dark:text-ink-muted-dark">Your code</Text>
            <Text className="my-2 font-bold text-4xl tracking-widest text-brand-600">
              {referralCode?.code ?? '—'}
            </Text>
            <View className="mt-2 w-full flex-row gap-3">
              <View className="flex-1">
                <Button label={copied ? 'Copied!' : 'Copy code'} variant="secondary" onPress={handleCopy} />
              </View>
              <View className="flex-1">
                <Button label="Share" onPress={handleShare} />
              </View>
            </View>
          </>
        )}
      </Card>

      <Card>
        <Text className="mb-3 font-semibold text-lg text-ink dark:text-ink-dark">Your referrals</Text>
        {isReferralsLoading ? (
          <ActivityIndicator />
        ) : !referrals || referrals.length === 0 ? (
          <Text className="text-ink-muted dark:text-ink-muted-dark">
            No referrals yet — share your code to get started.
          </Text>
        ) : (
          <>
            <View className="flex-row justify-between py-2">
              <Text className="text-ink-muted dark:text-ink-muted-dark">Pending</Text>
              <Text className="font-medium text-ink dark:text-ink-dark">{pendingCount}</Text>
            </View>
            <View className="flex-row justify-between border-t border-border py-2 dark:border-border-dark">
              <Text className="text-ink-muted dark:text-ink-muted-dark">Rewarded</Text>
              <Text className="font-medium text-ink dark:text-ink-dark">{rewardedCount}</Text>
            </View>
          </>
        )}
      </Card>
    </Screen>
  );
}
