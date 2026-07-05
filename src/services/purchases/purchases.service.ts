import { Platform } from 'react-native';
import Purchases, {
  type CustomerInfo,
  type PurchasesOfferings,
  type PurchasesPackage,
} from 'react-native-purchases';

function getApiKey(): string | undefined {
  return Platform.OS === 'ios'
    ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY
    : process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY;
}

/** Call once, the first time a user is known (see usePurchasesSync). */
export function configurePurchases(userId: string): void {
  const apiKey = getApiKey();
  if (!apiKey) {
    console.warn('RevenueCat API key is not configured for this platform — purchases are disabled.');
    return;
  }
  Purchases.configure({ apiKey, appUserID: userId });
}

/** Switches an already-configured SDK instance to a different user id. */
export async function loginPurchases(userId: string): Promise<CustomerInfo | null> {
  if (!getApiKey()) return null;
  const { customerInfo } = await Purchases.logIn(userId);
  return customerInfo;
}

export async function logoutPurchases(): Promise<void> {
  if (!getApiKey()) return;
  await Purchases.logOut();
}

export async function getOfferings(): Promise<PurchasesOfferings> {
  return Purchases.getOfferings();
}

export async function purchasePackage(pkg: PurchasesPackage): Promise<CustomerInfo> {
  const { customerInfo } = await Purchases.purchasePackage(pkg);
  return customerInfo;
}

export async function restorePurchases(): Promise<CustomerInfo> {
  return Purchases.restorePurchases();
}

export async function getCustomerInfo(): Promise<CustomerInfo> {
  return Purchases.getCustomerInfo();
}
