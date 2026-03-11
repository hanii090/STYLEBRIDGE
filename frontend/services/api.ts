// services/api.ts - API service with JWT auth interceptor
// NOTE: react-native-mmkv is intentionally NOT statically imported here.
// It requires a native build (dev build / bare workflow) and crashes Expo Go.
// The dynamic require() inside the try/catch below handles both cases.
import axios, { AxiosInstance } from 'axios';
import { Direction, Translation, WardrobeItem, ProductMatch } from '../store/useStore';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:8001';
export const TOKEN_KEY = 'auth_token';

// Storage wrapper — MMKV when available (dev build), in-process Map otherwise (Expo Go)
let _storage: { getString: (k: string) => string | null; set: (k: string, v: string) => void; delete: (k: string) => void };
try {
  const { MMKV } = require('react-native-mmkv');
  const _mmkv = new MMKV({ id: 'stylebridge-storage' });
  _storage = {
    getString: (k: string) => _mmkv.getString(k) ?? null,
    set: (k: string, v: string) => _mmkv.set(k, v),
    delete: (k: string) => _mmkv.delete(k),
  };
} catch {
  const _map = new Map<string, string>();
  _storage = {
    getString: (k: string) => _map.get(k) ?? null,
    set: (k: string, v: string) => { _map.set(k, v); },
    delete: (k: string) => { _map.delete(k); },
  };
}
export const storage = _storage;

export const getStoredToken = (): string | null => _storage.getString(TOKEN_KEY);
export const setStoredToken = (token: string) => _storage.set(TOKEN_KEY, token);
export const removeStoredToken = () => _storage.delete(TOKEN_KEY);

const api: AxiosInstance = axios.create({
  baseURL: `${BACKEND_URL}/api`,
  timeout: 120000,
  headers: { 'Content-Type': 'application/json' },
});

// Inject auth token on every request
api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Auth ──────────────────────────────────────────────────────────────────────

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  style_preferences?: string[];
  size?: string;
  member_since: string;
  color_profile?: object;
  style_profile?: object;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export const register = async (data: {
  email: string;
  password: string;
  name: string;
}): Promise<AuthResponse> => {
  const res = await api.post('/auth/register', data);
  if (res.data.token) setStoredToken(res.data.token);
  return res.data;
};

export const login = async (data: {
  email: string;
  password: string;
}): Promise<AuthResponse> => {
  const res = await api.post('/auth/login', data);
  if (res.data.token) setStoredToken(res.data.token);
  return res.data;
};

export const getMe = async (): Promise<{ user: AuthUser }> => {
  const res = await api.get('/auth/me');
  return res.data;
};

export const updateProfile = async (updates: Partial<AuthUser>): Promise<{ user: AuthUser }> => {
  const res = await api.patch('/auth/profile', updates);
  return res.data;
};

export const logout = () => {
  removeStoredToken();
};

// ── Translations ──────────────────────────────────────────────────────────────

export interface AnalyzeOutfitRequest {
  image_base64: string;
  direction: Direction;
}

export interface AnalyzeOutfitResponse {
  success: boolean;
  translation: Translation;
  product_matches: ProductMatch[];
}

export interface MixMatchRequest {
  wardrobe_items: WardrobeItem[];
}

export interface MixMatchResponse {
  success: boolean;
  suggestion: string;
  match_score: number;
  occasion: string;
  missing_piece?: { name: string; type: string; color: string };
}

export const analyzeOutfit = async (data: AnalyzeOutfitRequest): Promise<AnalyzeOutfitResponse> => {
  const res = await api.post('/translate/analyze', data);
  return res.data;
};

export const saveTranslation = async (translation: Translation) => {
  const res = await api.post('/translations/save', translation);
  return res.data;
};

export const getSavedTranslations = async () => {
  const res = await api.get('/translations/saved');
  return res.data;
};

export const getRecentTranslations = async (limit = 10) => {
  const res = await api.get('/translations/recent', { params: { limit } });
  return res.data;
};

export const getExploreTranslations = async (category?: string) => {
  const params = category ? { category } : {};
  const res = await api.get('/translations/explore', { params });
  return res.data;
};

// ── Try-on ────────────────────────────────────────────────────────────────────

export interface GenerateTryOnRequest {
  user_photo_base64: string;
  outfit_description: string;
  outfit_items: string[];
}

export interface GenerateTryOnResponse {
  success: boolean;
  generated_image_base64: string;
  match_assessment: string;
}

export const generateTryOn = async (data: GenerateTryOnRequest): Promise<GenerateTryOnResponse> => {
  const res = await api.post('/tryon/generate', data);
  return res.data;
};

// ── Wardrobe ──────────────────────────────────────────────────────────────────

export const getMixMatchSuggestion = async (data: MixMatchRequest): Promise<MixMatchResponse> => {
  const res = await api.post('/wardrobe/mix-match', data);
  return res.data;
};

export const extractWardrobeMetadata = async (image_base64: string) => {
  const res = await api.post('/wardrobe/extract-metadata', { image_base64 });
  return res.data;
};

// ── Products ──────────────────────────────────────────────────────────────────

export interface ProductSearchParams {
  q?: string;
  category?: string;
  brand_id?: string;
  occasion?: string;
  min_price?: number;
  max_price?: number;
  color_hex?: string;
  limit?: number;
}

export const searchProducts = async (params: ProductSearchParams) => {
  const res = await api.get('/products/search', { params });
  return res.data;
};

export const getBrands = async () => {
  const res = await api.get('/products/brands');
  return res.data;
};

export const triggerScraper = async (brands?: string[]) => {
  const res = await api.post('/scraper/trigger', brands ? { brands } : {});
  return res.data;
};

// ── AI Features ───────────────────────────────────────────────────────────────

export const generateOutfit = async (data: {
  occasion: string;
  mood: string;
  anchor_item?: object;
  wardrobe_summary?: object[];
}) => {
  const res = await api.post('/outfits/generate', data);
  return res.data;
};

export const sendChatMessage = async (data: {
  text?: string;
  image_base64?: string;
  conversation_history?: object[];
}) => {
  const res = await api.post('/chat/message', data);
  return res.data;
};

export const analyzeColorProfile = async (image_base64: string) => {
  const res = await api.post('/profile/color-analysis', { image_base64 });
  return res.data;
};

export default api;
