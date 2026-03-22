// services/safeStorage.ts — SSR-safe storage wrapper
// Provides AsyncStorage-like API that works on both server and client

const isServer = typeof window === 'undefined';

// In-memory fallback for SSR
const memoryStorage: Record<string, string> = {};

export const safeStorage = {
  getItem: async (key: string): Promise<string | null> => {
    if (isServer) {
      return memoryStorage[key] || null;
    }
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      return await AsyncStorage.getItem(key);
    } catch {
      return localStorage.getItem(key);
    }
  },
  
  setItem: async (key: string, value: string): Promise<void> => {
    if (isServer) {
      memoryStorage[key] = value;
      return;
    }
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.setItem(key, value);
    } catch {
      localStorage.setItem(key, value);
    }
  },
  
  removeItem: async (key: string): Promise<void> => {
    if (isServer) {
      delete memoryStorage[key];
      return;
    }
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.removeItem(key);
    } catch {
      localStorage.removeItem(key);
    }
  },
  
  multiGet: async (keys: string[]): Promise<[string, string | null][]> => {
    if (isServer) {
      return keys.map(k => [k, memoryStorage[k] || null]);
    }
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      return await AsyncStorage.multiGet(keys);
    } catch {
      return keys.map(k => [k, localStorage.getItem(k)]);
    }
  },
};

export default safeStorage;
