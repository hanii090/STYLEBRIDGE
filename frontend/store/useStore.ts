// store/useStore.ts - Zustand store for app state
import { create } from 'zustand';

export type Direction = 'westernToDesi' | 'desiToWestern' | 'fusion';
export type WardrobeCategory = 'All' | 'Tops' | 'Bottoms' | 'Outerwear' | 'Shoes' | 'Accessories' | 'Wishlist';
export type StyleSeason = 'Spring' | 'Summer' | 'Autumn' | 'Winter';
export type Occasion = 'date_night' | 'work' | 'casual' | 'travel' | 'wedding' | 'festive' | 'custom';

export interface TranslatedItem {
  id: string;
  name: string;
  type: string;
  color: string;
  brand: string;
  price: number;
  occasion: string;
  image?: string;
  shopUrl?: string;
}

export interface Translation {
  id: string;
  title: string;
  direction: Direction;
  vibes: string[];
  sourceImage: string;
  translatedItems: TranslatedItem[];
  culturalContext: string;
  colourPalette?: string[];
  createdAt: string;
}

export interface WardrobeItem {
  id: string;
  name: string;
  category: string;
  subcategory?: string;
  color: string;
  primary_color?: string;
  secondary_color?: string;
  color_name?: string;
  pattern?: string;
  fabric?: string;
  formality?: number;
  brand?: string;
  tags?: string[];
  is_wishlist?: boolean;
  wear_count?: number;
  last_worn_at?: string;
  image?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text?: string;
  imageUri?: string;
  products?: ProductMatch[];
  createdAt: string;
}

export interface ProductMatch {
  id: string;
  name: string;
  brand: string;
  price: string;
  color: string;
  imageUrl?: string;
  shopUrl: string;
  matchTier: 'exact' | 'closest' | 'alternative';
  matchReason?: string;
  inCloset?: boolean;
}

export interface GeneratedOutfit {
  id: string;
  occasion?: string;
  mood?: string;
  items: {
    source: 'wardrobe' | 'marketplace';
    item_id?: string;
    name: string;
    brand?: string;
    price?: string;
    color: string;
    imageUrl?: string;
    shopUrl?: string;
  }[];
  products: ProductMatch[];
  score: number;
  style_notes?: string;
  scores?: {
    color_fit: number;
    style_match: number;
    wardrobe_compatibility: number;
    overall: number;
  };
  occasion_tag?: string;
  missing_pieces?: { name: string; search_query: string; estimated_price: string }[];
  generated_at: string;
}

export interface ColorProfile {
  undertone: 'warm' | 'cool' | 'neutral';
  season: StyleSeason;
  best_colors: { hex: string; name: string }[];
  avoid_colors: { hex: string; name: string }[];
}

export interface StyleProfile {
  primary_style?: string;
  style_tags?: { tag: string; percentage: number }[];
  style_archetypes?: string[];
  occasions?: string[];
  budget_range?: string;
  preferred_brands?: string[];
}

export interface UserProfile {
  name: string;
  memberSince: string;
  stylePreferences: string[];
  size?: string;
  savedTranslations: string[];
  colorProfile?: ColorProfile;
  styleProfile?: StyleProfile;
}

export interface UserAvatar {
  imageUrl: string;
  bodyShape?: string;
  heightRange?: string;
  skinTone?: string;
}

export interface PendingTryOn {
  userPhoto: string;
  outfitPhoto: string;
}

export interface SavedLook {
  id: string;
  imageBase64: string;
  createdAt: string;
  thumbnail?: string;
  fileUri?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  style_preferences?: string[];
  size?: string;
  member_since: string;
  color_profile?: object;
  style_profile?: object;
  referral_code?: string;
  referred_by?: string;
}

interface AppState {
  // Auth
  currentUser: AuthUser | null;
  isAuthenticated: boolean;
  setCurrentUser: (user: AuthUser | null) => void;
  logoutUser: () => void;

  // User
  hasCompletedOnboarding: boolean;
  userProfile: UserProfile | null;
  userAvatar: UserAvatar | null;
  setHasCompletedOnboarding: (value: boolean) => void;
  setUserProfile: (profile: UserProfile) => void;
  setUserAvatar: (avatar: UserAvatar | null) => void;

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
  ownItemsOnly: boolean;
  addWardrobeItem: (item: WardrobeItem) => void;
  removeWardrobeItem: (id: string) => void;
  updateWardrobeItem: (id: string, updates: Partial<WardrobeItem>) => void;
  toggleWardrobeSelection: (id: string) => void;
  clearWardrobeSelection: () => void;
  toggleWishlist: (id: string) => void;
  setOwnItemsOnly: (value: boolean) => void;

  // Analysis state
  isAnalyzing: boolean;
  analysisStep: number;
  setIsAnalyzing: (value: boolean) => void;
  setAnalysisStep: (step: number) => void;

  // Try-on state
  userPhoto: string | null;
  tryOnOutfit: Translation | null;
  tryOnResult: string | null;
  tryOnAssessment: string | null;
  setUserPhoto: (photo: string | null) => void;
  setTryOnOutfit: (outfit: Translation | null) => void;
  setTryOnResult: (result: string | null) => void;
  setTryOnAssessment: (assessment: string | null) => void;

  // Image pipeline
  currentImageUri: string | null;
  setCurrentImageUri: (uri: string | null) => void;

  // Chat
  chatMessages: ChatMessage[];
  addChatMessage: (msg: ChatMessage) => void;
  removeChatMessage: (id: string) => void;
  clearChat: () => void;

  // Outfit generation
  generatedOutfits: GeneratedOutfit[];
  dailySuggestion: GeneratedOutfit | null;
  selectedOccasion: Occasion | null;
  addGeneratedOutfit: (outfit: GeneratedOutfit) => void;
  setGeneratedOutfits: (outfits: GeneratedOutfit[]) => void;
  setDailySuggestion: (outfit: GeneratedOutfit | null) => void;
  setSelectedOccasion: (occasion: Occasion | null) => void;

  // Color & style analysis
  colorProfile: ColorProfile | null;
  styleProfile: StyleProfile | null;
  setColorProfile: (profile: ColorProfile | null) => void;
  setStyleProfile: (profile: StyleProfile | null) => void;

  // Chat session tracking (for FAB pulse)
  chatSessionCount: number;
  incrementChatSessionCount: () => void;

  // Screenshot try-on pipeline
  pendingTryOn: PendingTryOn | null;
  setPendingTryOn: (data: PendingTryOn | null) => void;

  // Pre-loaded outfit URL from Explore "Try On" flow
  preloadedOutfitUrl: string | null;
  setPreloadedOutfitUrl: (url: string | null) => void;

  // Saved looks (try-on results)
  savedLooks: SavedLook[];
  addSavedLook: (look: SavedLook) => void;
  removeSavedLook: (id: string) => void;

  // Gender preference (persisted from quiz)
  selectedGender: string;
  setSelectedGender: (gender: string) => void;
}

export const useStore = create<AppState>((set, get) => ({
  // Auth
  currentUser: null,
  isAuthenticated: false,
  setCurrentUser: (user) => set({ currentUser: user, isAuthenticated: !!user }),
  logoutUser: () => set({
    currentUser: null,
    isAuthenticated: false,
    hasCompletedOnboarding: false,
    recentTranslations: [],
    savedTranslations: [],
    wardrobeItems: [],
    chatMessages: [],
    generatedOutfits: [],
    colorProfile: null,
    styleProfile: null,
  }),

  // User
  hasCompletedOnboarding: false,
  userProfile: null,
  userAvatar: null,
  setHasCompletedOnboarding: (value) => set({ hasCompletedOnboarding: value }),
  setUserProfile: (profile) => set({ userProfile: profile }),
  setUserAvatar: (avatar) => set({ userAvatar: avatar }),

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
  ownItemsOnly: false,
  addWardrobeItem: (item) =>
    set((state) => ({
      wardrobeItems: [...state.wardrobeItems, item],
    })),
  removeWardrobeItem: (id) =>
    set((state) => ({
      wardrobeItems: state.wardrobeItems.filter((item) => item.id !== id),
    })),
  updateWardrobeItem: (id, updates) =>
    set((state) => ({
      wardrobeItems: state.wardrobeItems.map((item) =>
        item.id === id ? { ...item, ...updates } : item
      ),
    })),
  toggleWardrobeSelection: (id) =>
    set((state) => ({
      selectedWardrobeItems: state.selectedWardrobeItems.includes(id)
        ? state.selectedWardrobeItems.filter((i) => i !== id)
        : [...state.selectedWardrobeItems, id],
    })),
  clearWardrobeSelection: () => set({ selectedWardrobeItems: [] }),
  toggleWishlist: (id) =>
    set((state) => ({
      wardrobeItems: state.wardrobeItems.map((item) =>
        item.id === id ? { ...item, is_wishlist: !item.is_wishlist } : item
      ),
    })),
  setOwnItemsOnly: (value) => set({ ownItemsOnly: value }),

  // Analysis state
  isAnalyzing: false,
  analysisStep: 0,
  setIsAnalyzing: (value) => set({ isAnalyzing: value }),
  setAnalysisStep: (step) => set({ analysisStep: step }),

  // Try-on state
  userPhoto: null,
  tryOnOutfit: null,
  tryOnResult: null,
  tryOnAssessment: null,
  setUserPhoto: (photo) => set({ userPhoto: photo }),
  setTryOnOutfit: (outfit) => set({ tryOnOutfit: outfit }),
  setTryOnResult: (result) => set({ tryOnResult: result }),
  setTryOnAssessment: (assessment) => set({ tryOnAssessment: assessment }),

  // Image pipeline
  currentImageUri: null,
  setCurrentImageUri: (uri) => set({ currentImageUri: uri }),

  // Chat
  chatMessages: [],
  addChatMessage: (msg) =>
    set((state) => ({ chatMessages: [...state.chatMessages, msg] })),
  removeChatMessage: (id) =>
    set((state) => ({ chatMessages: state.chatMessages.filter((m) => m.id !== id) })),
  clearChat: () => set({ chatMessages: [] }),

  // Outfit generation
  generatedOutfits: [],
  dailySuggestion: null,
  selectedOccasion: null,
  addGeneratedOutfit: (outfit) =>
    set((state) => ({ generatedOutfits: [outfit, ...state.generatedOutfits.slice(0, 49)] })),
  setGeneratedOutfits: (outfits) => set({ generatedOutfits: outfits }),
  setDailySuggestion: (outfit) => set({ dailySuggestion: outfit }),
  setSelectedOccasion: (occasion) => set({ selectedOccasion: occasion }),

  // Color & style analysis
  colorProfile: null,
  styleProfile: null,
  setColorProfile: (profile) => set({ colorProfile: profile }),
  setStyleProfile: (profile) => set({ styleProfile: profile }),

  // Chat session tracking
  chatSessionCount: 0,
  incrementChatSessionCount: () =>
    set((state) => ({ chatSessionCount: state.chatSessionCount + 1 })),

  // Screenshot try-on pipeline
  pendingTryOn: null,
  setPendingTryOn: (data) => set({ pendingTryOn: data }),

  // Pre-loaded outfit URL from Explore "Try On" flow
  preloadedOutfitUrl: null,
  setPreloadedOutfitUrl: (url) => set({ preloadedOutfitUrl: url }),

  // Saved looks
  savedLooks: [],
  addSavedLook: (look) =>
    set((state) => ({ savedLooks: [look, ...state.savedLooks.slice(0, 99)] })),
  removeSavedLook: (id) =>
    set((state) => ({ savedLooks: state.savedLooks.filter((l) => l.id !== id) })),

  // Gender preference
  selectedGender: '',
  setSelectedGender: (gender) => set({ selectedGender: gender }),
}));
