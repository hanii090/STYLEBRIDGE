// services/api.ts - API service with JWT auth interceptor
import axios, { AxiosInstance } from 'axios';
import * as WebBrowser from 'expo-web-browser';
import { Alert, Linking } from 'react-native';
import { Direction, Translation, WardrobeItem, ProductMatch } from '../store/useStore';
import {
  getAuthToken,
  setAuthToken,
  clearAuthToken,
  storageGet,
  STORAGE_KEYS,
} from './storage';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:8001';
export const TOKEN_KEY = STORAGE_KEYS.AUTH_TOKEN;

export const storage = {
  getString: storageGet,
  set: setAuthToken,
  delete: clearAuthToken,
};

export const getStoredToken = getAuthToken;
export const setStoredToken = setAuthToken;
export const removeStoredToken = clearAuthToken;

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

// Handle 401 — expired token → clear auth and let the app redirect to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      removeStoredToken();
    }
    return Promise.reject(error);
  },
);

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
  referral_code?: string;
  referred_by?: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface RegisterResponse {
  requires_confirmation?: boolean;
  email?: string;
  message?: string;
  user_id?: string;
  token?: string;
  user?: AuthUser;
}

export const register = async (data: {
  email: string;
  password: string;
  name: string;
}): Promise<RegisterResponse> => {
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

// ── Try-on (via Supabase Edge Function) ──────────────────────────────────────

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

export interface GenerateTryOnResponse {
  success: boolean;
  generated_image_base64: string;
  match_assessment: string;
  error?: string;
}

export const generateTryOnFromImage = async (data: {
  user_photo_base64: string;
  outfit_image_base64: string;
}): Promise<GenerateTryOnResponse> => {
  const url = `${SUPABASE_URL}/functions/v1/tryon-generate`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      'apikey': SUPABASE_ANON_KEY,
    },
    body: JSON.stringify(data),
  });
  if (!resp.ok) {
    const text = await resp.text().catch(() => 'Unknown error');
    throw new Error(`Edge Function error (${resp.status}): ${text}`);
  }
  return resp.json();
};

// ── Subscriptions ─────────────────────────────────────────────────────────

export interface SaveSubscriptionRequest {
  plan_id: string;
  status?: string;
  platform?: string;
  product_identifier?: string;
  expires_at?: string;
}

export const saveSubscription = async (data: SaveSubscriptionRequest) => {
  const res = await api.post('/subscriptions/save', data);
  return res.data;
};

export const getSubscriptionStatus = async () => {
  const res = await api.get('/subscriptions/status');
  return res.data;
};

// ── Credits ──────────────────────────────────────────────────────────────────

export const getCreditsBalance = async () => {
  const res = await api.get('/credits/balance');
  return res.data;
};

export const addCreditsToAccount = async (amount: number, source = 'iap') => {
  const res = await api.post('/credits/add', { amount, source });
  return res.data;
};

export const useCredit = async () => {
  const res = await api.post('/credits/use');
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
  gender?: string;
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
  const res = await api.post('/scraper/trigger', brands ?? []);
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

// ── Referral System ──────────────────────────────────────────────────────────

export interface ReferralCodeResponse {
  success: boolean;
  referral_code: string;
  claims: number;
}

export const getReferralCode = async (): Promise<ReferralCodeResponse> => {
  const res = await api.get('/referral/code');
  return res.data;
};

export const claimReferralCode = async (code: string): Promise<{ success: boolean; message: string }> => {
  const res = await api.post('/referral/claim', { code });
  return res.data;
};

// ── Shop URL helper ───────────────────────────────────────────────────────────
export const openShopUrl = async (
  url?: string | null,
  meta?: { productId?: string; brandId?: string; productName?: string },
): Promise<void> => {
  const trimmed = url?.trim() ?? '';
  const isValid = trimmed.startsWith('http://') || trimmed.startsWith('https://');

  if (!trimmed || !isValid) {
    Alert.alert('No shop link', 'A direct shop link isn\'t available for this item yet.');
    return;
  }

  let finalUrl = trimmed;
  // Fire-and-forget affiliate click tracking — append UTM params
  if (meta?.brandId) {
    try {
      const res = await api.post('/affiliate/track', {
        product_id: meta.productId || null,
        brand_id: meta.brandId,
        shop_url: trimmed,
        product_name: meta.productName || null,
      });
      if (res.data?.url) finalUrl = res.data.url;
    } catch {
      // Tracking failed — continue with original URL
    }
  }

  try {
    await WebBrowser.openBrowserAsync(finalUrl, {
      dismissButtonStyle: 'close',
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.AUTOMATIC,
    });
  } catch {
    try {
      const canOpen = await Linking.canOpenURL(finalUrl);
      if (canOpen) {
        await Linking.openURL(finalUrl);
      } else {
        Alert.alert('Cannot open link', 'This shop link could not be opened. Try visiting the brand website directly.');
      }
    } catch {
      Alert.alert('Cannot open link', 'This shop link could not be opened on your device.');
    }
  }
};

export default api;
