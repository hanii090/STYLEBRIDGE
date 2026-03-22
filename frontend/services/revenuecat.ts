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

// Check if running in Expo Go or web
const isExpoGo = Constants.appOwnership === 'expo';
const isWeb = Platform.OS === 'web';

export function initRevenueCat(userId?: string) {
  if (_initialized) return;
  
  // Skip on web and Expo Go (RevenueCat doesn't work properly there)
  if (isWeb || isExpoGo) {
    console.info('[RevenueCat] Skipped — not supported in Expo Go/web.');
    _initialized = true; // Mark as initialized to prevent retry
    return;
  }
  
  const apiKey = Platform.OS === 'ios' ? RC_IOS_KEY : RC_ANDROID_KEY;
  if (!apiKey) {
    console.warn('[RevenueCat] No API key set — purchases disabled.');
    return;
  }
  
  try {
    Purchases.setLogLevel(LOG_LEVEL.WARN);
    Purchases.configure({ apiKey, appUserID: userId ?? null });
    _initialized = true;
  } catch (e) {
    console.warn('[RevenueCat] Init failed:', e);
    _initialized = true; // Prevent retry on error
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

export async function purchasePackage(pkg: PurchasesPackage): Promise<boolean> {
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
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
