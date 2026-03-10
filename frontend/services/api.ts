// services/api.ts - API service for backend communication
import axios from 'axios';
import { Direction, Translation, WardrobeItem } from '../store/useStore';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

const api = axios.create({
  baseURL: `${BACKEND_URL}/api`,
  timeout: 120000, // 2 minutes for AI processing
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface AnalyzeOutfitRequest {
  image_base64: string;
  direction: Direction;
}

export interface AnalyzeOutfitResponse {
  success: boolean;
  translation: Translation;
}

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

export interface MixMatchRequest {
  wardrobe_items: WardrobeItem[];
}

export interface MixMatchResponse {
  success: boolean;
  suggestion: string;
  match_score: number;
  occasion: string;
  missing_piece?: {
    name: string;
    type: string;
    color: string;
  };
}

// API Functions
export const analyzeOutfit = async (
  data: AnalyzeOutfitRequest
): Promise<AnalyzeOutfitResponse> => {
  const response = await api.post('/translate/analyze', data);
  return response.data;
};

export const generateTryOn = async (
  data: GenerateTryOnRequest
): Promise<GenerateTryOnResponse> => {
  const response = await api.post('/tryon/generate', data);
  return response.data;
};

export const getMixMatchSuggestion = async (
  data: MixMatchRequest
): Promise<MixMatchResponse> => {
  const response = await api.post('/wardrobe/mix-match', data);
  return response.data;
};

export const saveTranslation = async (translation: Translation) => {
  const response = await api.post('/translations/save', translation);
  return response.data;
};

export const getSavedTranslations = async () => {
  const response = await api.get('/translations/saved');
  return response.data;
};

export const getExploreTranslations = async (category?: string) => {
  const params = category ? { category } : {};
  const response = await api.get('/translations/explore', { params });
  return response.data;
};

export default api;
