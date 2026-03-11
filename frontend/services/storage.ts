// services/storage.ts — typed MMKV storage wrapper
// Keys are centralised here so nothing is hard-coded across the app.

let _mmkv: any = null;

function getMMKV() {
  if (_mmkv) return _mmkv;
  try {
    const { MMKV } = require('react-native-mmkv');
    _mmkv = new MMKV({ id: 'stylebridge-storage' });
  } catch {
    // Fallback for Expo Go / web
    const map = new Map<string, string>();
    _mmkv = {
      getString: (k: string) => map.get(k) ?? undefined,
      set: (k: string, v: string) => map.set(k, v),
      delete: (k: string) => map.delete(k),
    };
  }
  return _mmkv;
}

// ── Typed keys ───────────────────────────────────────────────────────────────

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  HAS_SEEN_ONBOARDING: 'has_seen_onboarding',
  ONBOARDING_QUIZ: 'onboarding_quiz',
  USER_PROFILE: 'user_profile',
} as const;

// ── Generic helpers ───────────────────────────────────────────────────────────

export function storageGet(key: string): string | null {
  return getMMKV().getString(key) ?? null;
}

export function storageSet(key: string, value: string): void {
  getMMKV().set(key, value);
}

export function storageDelete(key: string): void {
  getMMKV().delete(key);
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
}

export const getOnboardingQuiz = (): OnboardingQuiz | null => {
  const raw = storageGet(STORAGE_KEYS.ONBOARDING_QUIZ);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
};

export const setOnboardingQuiz = (quiz: OnboardingQuiz): void =>
  storageSet(STORAGE_KEYS.ONBOARDING_QUIZ, JSON.stringify(quiz));
