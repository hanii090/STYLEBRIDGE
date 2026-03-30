import {
  getHasSeenOnboarding,
  setHasSeenOnboarding,
  storageDelete,
  storageSet,
  STORAGE_KEYS,
  hydrateStorage
} from '../storage';
import { safeStorage } from '../safeStorage';

jest.mock('../safeStorage', () => ({
  safeStorage: {
    getItem: jest.fn(),
    setItem: jest.fn().mockResolvedValue(undefined),
    removeItem: jest.fn().mockResolvedValue(undefined),
    multiGet: jest.fn().mockResolvedValue([]),
  }
}));

describe('getHasSeenOnboarding', () => {
  beforeEach(() => {
    // Clear the internal map by deleting the key before each test
    storageDelete(STORAGE_KEYS.HAS_SEEN_ONBOARDING);
    jest.clearAllMocks();
  });

  it('should return false by default (when not set)', () => {
    expect(getHasSeenOnboarding()).toBe(false);
  });

  it('should return true when has seen onboarding is set to "true" using setHasSeenOnboarding', () => {
    setHasSeenOnboarding();
    expect(getHasSeenOnboarding()).toBe(true);
    expect(safeStorage.setItem).toHaveBeenCalledWith(STORAGE_KEYS.HAS_SEEN_ONBOARDING, 'true');
  });

  it('should return false if the value is explicitly set to something else', () => {
    storageSet(STORAGE_KEYS.HAS_SEEN_ONBOARDING, 'false');
    expect(getHasSeenOnboarding()).toBe(false);
    expect(safeStorage.setItem).toHaveBeenCalledWith(STORAGE_KEYS.HAS_SEEN_ONBOARDING, 'false');
  });

  it('should return true after storage hydration if value was set in safeStorage', async () => {
    (safeStorage.multiGet as jest.Mock).mockResolvedValue([
      [STORAGE_KEYS.HAS_SEEN_ONBOARDING, 'true']
    ]);

    await hydrateStorage();

    expect(getHasSeenOnboarding()).toBe(true);
  });

  it('should return false after storage hydration if value was not "true" in safeStorage', async () => {
    (safeStorage.multiGet as jest.Mock).mockResolvedValue([
      [STORAGE_KEYS.HAS_SEEN_ONBOARDING, 'false']
    ]);

    await hydrateStorage();

    expect(getHasSeenOnboarding()).toBe(false);
  });
});
