// services/storage.ts — typed key-value storage wrapper
// Uses an in-memory Map as a synchronous cache, backed by AsyncStorage for
// persistence across app restarts. Call hydrateStorage() at app boot to
// load persisted values into the cache before any reads occur.

import AsyncStorage from '@react-native-async-storage/async-storage';

// ── Typed keys ───────────────────────────────────────────────────────────────

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  HAS_SEEN_ONBOARDING: 'has_seen_onboarding',
  ONBOARDING_QUIZ: 'onboarding_quiz',
  USER_PROFILE: 'user_profile',
} as const;

const _map = new Map<string, string>();

// Hydrate all known keys from AsyncStorage into the in-memory cache.
// Call this once in the root layout before the app renders.
export async function hydrateStorage(): Promise<void> {
  try {
    const keys = Object.values(STORAGE_KEYS) as string[];
    const pairs = await AsyncStorage.multiGet(keys);
    for (const [key, value] of pairs) {
      if (value !== null) _map.set(key, value);
    }
  } catch {
    // Storage unavailable — app continues with empty cache
  }
}

const _store = {
  getString: (k: string): string | undefined => _map.get(k),
  set: (k: string, v: string): void => {
    _map.set(k, v);
    AsyncStorage.setItem(k, v).catch(() => {});
  },
  delete: (k: string): void => {
    _map.delete(k);
    AsyncStorage.removeItem(k).catch(() => {});
  },
};

// ── Generic helpers ───────────────────────────────────────────────────────────

export function storageGet(key: string): string | null {
  return _store.getString(key) ?? null;
}

export function storageSet(key: string, value: string): void {
  _store.set(key, value);
}

export function storageDelete(key: string): void {
  _store.delete(key);
}

// ── Auth ─────────────────────────────────────────────────────────────────────

export const getAuthToken = (): string | null =>
  storageGet(STORAGE_KEYS.AUTH_TOKEN);

export const setAuthToken = (token: string): void =>
  storageSet(STORAGE_KEYS.AUTH_TOKEN, token);

export const clearAuthToken = (): void =>
  storageDelete(STORAGE_KEYS.AUTH_TOKEN);

// ── Onboarding ───────────────────────────────────────────────────────────────

export const getHasSeenOnboarding = (): boolean =>
  storageGet(STORAGE_KEYS.HAS_SEEN_ONBOARDING) === 'true';

export const setHasSeenOnboarding = (): void =>
  storageSet(STORAGE_KEYS.HAS_SEEN_ONBOARDING, 'true');

export interface OnboardingQuiz {
  occasions: string[];
  aesthetics: string[];
  budget: string;
  gender?: string;
}

export const getOnboardingQuiz = (): OnboardingQuiz | null => {
  const raw = storageGet(STORAGE_KEYS.ONBOARDING_QUIZ);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
};

export const setOnboardingQuiz = (quiz: OnboardingQuiz): void =>
  storageSet(STORAGE_KEYS.ONBOARDING_QUIZ, JSON.stringify(quiz));
