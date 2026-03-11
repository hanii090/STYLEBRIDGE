// services/storage.ts — typed key-value storage wrapper
// react-native-mmkv v4 uses NitroModules which is incompatible with Expo Go.
// Using an in-memory Map here (works in Expo Go + web).
// For EAS native builds, swap _store for an MMKV instance.

const _map = new Map<string, string>();
const _store = {
  getString: (k: string): string | undefined => _map.get(k),
  set: (k: string, v: string): void => { _map.set(k, v); },
  delete: (k: string): void => { _map.delete(k); },
};

// ── Typed keys ───────────────────────────────────────────────────────────────

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  HAS_SEEN_ONBOARDING: 'has_seen_onboarding',
  ONBOARDING_QUIZ: 'onboarding_quiz',
  USER_PROFILE: 'user_profile',
} as const;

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
