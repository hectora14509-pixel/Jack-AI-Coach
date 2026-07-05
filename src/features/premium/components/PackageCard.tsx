import { Pressable, Text, View } from 'react-native';
import type { PurchasesPackage } from 'react-native-purchases';

export interface PackageCardProps {
  pkg: PurchasesPackage;
  selected: boolean;
  onSelect: () => void;
}

const PACKAGE_TYPE_LABELS: Record<string, string> = {
  LIFETIME: 'Lifetime',
  ANNUAL: 'Yearly',
  SIX_MONTH: '6 Months',
  THREE_MONTH: '3 Months',
  TWO_MONTH: '2 Months',
  MONTHLY: 'Monthly',
  WEEKLY: 'Weekly',
};

export function PackageCard({ pkg, selected, onSelect }: PackageCardProps) {
  const label = PACKAGE_TYPE_LABELS[pkg.packageType] ?? pkg.product.title;

  return (
    <Pressable
      onPress={onSelect}
      className={`mb-3 rounded-2xl border px-4 py-4 ${
        selected
          ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/30'
          : 'border-border dark:border-border-dark'
      }`}
    >
      <View className="flex-row items-center justify-between">
        <Text
          className={`font-semibold text-base ${
            selected ? 'text-brand-700 dark:text-brand-300' : 'text-ink dark:text-ink-dark'
          }`}
        >
          {label}
        </Text>
        <Text
          className={`font-bold text-lg ${
            selected ? 'text-brand-700 dark:text-brand-300' : 'text-ink dark:text-ink-dark'
          }`}
        >
          {pkg.product.priceString}
        </Text>
      </View>
      {pkg.product.description ? (
        <Text className="mt-1 text-ink-muted text-sm dark:text-ink-muted-dark">
          {pkg.product.description}
        </Text>
      ) : null}
    </Pressable>
  );
}
