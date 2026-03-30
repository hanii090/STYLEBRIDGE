// services/revenuecat.ts — RevenueCat SDK wrapper
import Purchases, {
  type PurchasesOffering,
  type PurchasesPackage,
  LOG_LEVEL,
} from 'react-native-purchases';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

const RC_IOS_KEY     = process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY     ?? '';
const RC_ANDROID_KEY = process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? '';

export const ENTITLEMENT_PRO = 'pro';

let _initialized = false;

// SDK 54+: use executionEnvironment instead of deprecated appOwnership
const isExpoGo = (Constants.executionEnvironment as string) === 'storeClient';
const isWeb = Platform.OS === 'web';

// True placeholder key — treat as unconfigured
const isPlaceholderKey = (key: string) =>
  !key || key === 'test_key' || key.startsWith('your_');

export function initRevenueCat(userId?: string) {
  if (_initialized) return;

  // Skip on web and Expo Go (native IAP APIs unavailable)
  if (isWeb || isExpoGo) {
    console.info('[RevenueCat] Skipped — not supported in Expo Go/web.');
    _initialized = true;
    return;
  }

  const apiKey = Platform.OS === 'ios' ? RC_IOS_KEY : RC_ANDROID_KEY;
  if (isPlaceholderKey(apiKey)) {
    console.warn('[RevenueCat] API key not configured — purchases disabled. Set EXPO_PUBLIC_REVENUECAT_IOS_KEY in .env');
    _initialized = true; // prevent retry
    return;
  }

  try {
    Purchases.setLogLevel(__DEV__ ? LOG_LEVEL.DEBUG : LOG_LEVEL.WARN);
    Purchases.configure({ apiKey, appUserID: userId ?? null });
    _initialized = true;
  } catch (e) {
    console.warn('[RevenueCat] Init failed:', e);
    _initialized = true; // prevent retry
  }
}

export async function identifyUser(userId: string) {
  if (!_initialized) return;
  try {
    await Purchases.logIn(userId);
  } catch {}
}

export async function checkIsPro(): Promise<boolean> {
  if (!_initialized) return false;
  try {
    const info = await Purchases.getCustomerInfo();
    return (
      info.entitlements.active[ENTITLEMENT_PRO] !== undefined
    );
  } catch {
    return false;
  }
}

export async function getOfferings(): Promise<PurchasesOffering | null> {
  if (!_initialized) return null;
  try {
    const offerings = await Purchases.getOfferings();
    return offerings.current ?? null;
  } catch {
    return null;
  }
}

/**
 * Purchase a package.
 * - For subscriptions: returns true only if the `pro` entitlement is now active.
 * - For consumables (credits packs): returns true if the purchase completed
 *   without throwing, regardless of entitlement (consumables aren't entitlements).
 */
export async function purchasePackage(
  pkg: PurchasesPackage,
  isConsumable = false,
): Promise<boolean> {
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    if (isConsumable) return true; // consumable completed — caller grants credits
    return customerInfo.entitlements.active[ENTITLEMENT_PRO] !== undefined;
  } catch (e: any) {
    if (e?.userCancelled) return false;
    throw e;
  }
}

export async function restorePurchases(): Promise<boolean> {
  try {
    const info = await Purchases.restorePurchases();
    return info.entitlements.active[ENTITLEMENT_PRO] !== undefined;
  } catch {
    return false;
  }
}
