// store/useStore.ts - Zustand store for app state
import { create } from 'zustand';

export type Direction = 'westernToDesi' | 'desiToWestern' | 'fusion';

export interface TranslatedItem {
  id: string;
  name: string;
  type: string;
  color: string;
  brand: string;
  price: number;
  occasion: string;
}

export interface Translation {
  id: string;
  title: string;
  direction: Direction;
  vibes: string[];
  sourceImage: string;
  translatedItems: TranslatedItem[];
  culturalContext: string;
  createdAt: string;
}

export interface WardrobeItem {
  id: string;
  name: string;
  category: string;
  color: string;
  image?: string;
}

export interface UserProfile {
  name: string;
  memberSince: string;
  stylePreferences: string[];
  size?: string;
  savedTranslations: string[];
}

interface AppState {
  // User
  hasCompletedOnboarding: boolean;
  userProfile: UserProfile | null;
  setHasCompletedOnboarding: (value: boolean) => void;
  setUserProfile: (profile: UserProfile) => void;

  // Translation
  selectedDirection: Direction;
  currentTranslation: Translation | null;
  recentTranslations: Translation[];
  savedTranslations: Translation[];
  setSelectedDirection: (direction: Direction) => void;
  setCurrentTranslation: (translation: Translation | null) => void;
  addRecentTranslation: (translation: Translation) => void;
  saveTranslation: (translation: Translation) => void;
  unsaveTranslation: (id: string) => void;

  // Wardrobe
  wardrobeItems: WardrobeItem[];
  selectedWardrobeItems: string[];
  addWardrobeItem: (item: WardrobeItem) => void;
  removeWardrobeItem: (id: string) => void;
  toggleWardrobeSelection: (id: string) => void;
  clearWardrobeSelection: () => void;

  // Analysis state
  isAnalyzing: boolean;
  analysisStep: number;
  setIsAnalyzing: (value: boolean) => void;
  setAnalysisStep: (step: number) => void;

  // Try-on state
  userPhoto: string | null;
  tryOnOutfit: Translation | null;
  tryOnResult: string | null;
  setUserPhoto: (photo: string | null) => void;
  setTryOnOutfit: (outfit: Translation | null) => void;
  setTryOnResult: (result: string | null) => void;
}

export const useStore = create<AppState>((set, get) => ({
  // User
  hasCompletedOnboarding: false,
  userProfile: null,
  setHasCompletedOnboarding: (value) => set({ hasCompletedOnboarding: value }),
  setUserProfile: (profile) => set({ userProfile: profile }),

  // Translation
  selectedDirection: 'westernToDesi',
  currentTranslation: null,
  recentTranslations: [],
  savedTranslations: [],
  setSelectedDirection: (direction) => set({ selectedDirection: direction }),
  setCurrentTranslation: (translation) => set({ currentTranslation: translation }),
  addRecentTranslation: (translation) =>
    set((state) => ({
      recentTranslations: [translation, ...state.recentTranslations.slice(0, 9)],
    })),
  saveTranslation: (translation) =>
    set((state) => ({
      savedTranslations: [...state.savedTranslations, translation],
    })),
  unsaveTranslation: (id) =>
    set((state) => ({
      savedTranslations: state.savedTranslations.filter((t) => t.id !== id),
    })),

  // Wardrobe
  wardrobeItems: [],
  selectedWardrobeItems: [],
  addWardrobeItem: (item) =>
    set((state) => ({
      wardrobeItems: [...state.wardrobeItems, item],
    })),
  removeWardrobeItem: (id) =>
    set((state) => ({
      wardrobeItems: state.wardrobeItems.filter((item) => item.id !== id),
    })),
  toggleWardrobeSelection: (id) =>
    set((state) => ({
      selectedWardrobeItems: state.selectedWardrobeItems.includes(id)
        ? state.selectedWardrobeItems.filter((i) => i !== id)
        : [...state.selectedWardrobeItems, id],
    })),
  clearWardrobeSelection: () => set({ selectedWardrobeItems: [] }),

  // Analysis state
  isAnalyzing: false,
  analysisStep: 0,
  setIsAnalyzing: (value) => set({ isAnalyzing: value }),
  setAnalysisStep: (step) => set({ analysisStep: step }),

  // Try-on state
  userPhoto: null,
  tryOnOutfit: null,
  tryOnResult: null,
  setUserPhoto: (photo) => set({ userPhoto: photo }),
  setTryOnOutfit: (outfit) => set({ tryOnOutfit: outfit }),
  setTryOnResult: (result) => set({ tryOnResult: result }),
}));
