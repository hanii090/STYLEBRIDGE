// services/api.ts — Supabase-only API layer (no Python backend)
import * as WebBrowser from 'expo-web-browser';
import { Alert, Linking } from 'react-native';
import { supabase } from './supabase';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

// ── Helpers ──────────────────────────────────────────────────────────────────

async function callEdgeFunction(fnName: string, body: object) {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token || SUPABASE_ANON_KEY;

  const resp = await fetch(`${SUPABASE_URL}/functions/v1/${fnName}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      'apikey': SUPABASE_ANON_KEY,
    },
    body: JSON.stringify(body),
  });
  if (!resp.ok) {
    const text = await resp.text().catch(() => 'Unknown error');
    throw new Error(`Edge Function error (${resp.status}): ${text}`);
  }
  return resp.json();
}

function generateReferralCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'ZB-';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

// ── Auth (Supabase Auth) ────────────────────────────────────────────────────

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

function profileToAuthUser(profile: any, email: string, id: string): AuthUser {
  return {
    id,
    email,
    name: profile?.name || email.split('@')[0],
    style_preferences: profile?.style_preferences || [],
    size: profile?.size || undefined,
    member_since: profile?.created_at || new Date().toISOString(),
    color_profile: profile?.color_profile || undefined,
    style_profile: profile?.style_profile || undefined,
    referral_code: profile?.referral_code || undefined,
    referred_by: profile?.referred_by || undefined,
  };
}

export const register = async (data: {
  email: string;
  password: string;
  name: string;
}): Promise<RegisterResponse> => {
  const { data: authData, error } = await supabase.auth.signUp({
    email: data.email,
    password: data.password,
    options: { data: { name: data.name } },
  });
  if (error) throw new Error(error.message);

  const needsConfirm = !authData.session;
  if (needsConfirm) {
    return {
      requires_confirmation: true,
      email: data.email,
      message: 'Check your email to confirm your account.',
    };
  }

  const user = authData.user!;
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  return {
    token: authData.session!.access_token,
    user_id: user.id,
    user: profileToAuthUser(profile, user.email!, user.id),
  };
};

export const login = async (data: {
  email: string;
  password: string;
}): Promise<AuthResponse> => {
  const { data: authData, error } = await supabase.auth.signInWithPassword({
    email: data.email,
    password: data.password,
  });
  if (error) throw new Error(error.message);

  const user = authData.user!;
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  return {
    token: authData.session!.access_token,
    user: profileToAuthUser(profile, user.email!, user.id),
  };
};

export const getMe = async (): Promise<{ user: AuthUser }> => {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error(error?.message || 'Not authenticated');

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  return { user: profileToAuthUser(profile, user.email!, user.id) };
};

export const updateProfile = async (updates: Partial<AuthUser>): Promise<{ user: AuthUser }> => {
  const { data: { user }, error: authErr } = await supabase.auth.getUser();
  if (authErr || !user) throw new Error('Not authenticated');

  const dbUpdates: Record<string, any> = {};
  if (updates.name !== undefined) dbUpdates.name = updates.name;
  if (updates.style_preferences !== undefined) dbUpdates.style_preferences = updates.style_preferences;
  if (updates.size !== undefined) dbUpdates.size = updates.size;
  if (updates.color_profile !== undefined) dbUpdates.color_profile = updates.color_profile;
  if (updates.style_profile !== undefined) dbUpdates.style_profile = updates.style_profile;

  const { error } = await supabase.from('profiles').update(dbUpdates).eq('id', user.id);
  if (error) throw new Error(error.message);

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  return { user: profileToAuthUser(profile, user.email!, user.id) };
};

export const logout = async () => {
  await supabase.auth.signOut();
};

// ── Try-on (Supabase Edge Function) ─────────────────────────────────────────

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
  return callEdgeFunction('tryon-generate', data);
};

// ── Subscriptions (direct Supabase) ─────────────────────────────────────────

export interface SaveSubscriptionRequest {
  plan_id: string;
  status?: string;
  platform?: string;
  product_identifier?: string;
  expires_at?: string;
}

export const saveSubscription = async (data: SaveSubscriptionRequest) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase.from('subscriptions').upsert({
    user_id: user.id,
    plan_id: data.plan_id,
    status: data.status || 'active',
    platform: data.platform || 'ios',
    product_identifier: data.product_identifier || null,
    expires_at: data.expires_at || null,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id' });
  if (error) throw new Error(error.message);
  return { success: true };
};

export const getSubscriptionStatus = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { active: false };

  const { data } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  return { active: !!data, subscription: data };
};

// ── Credits (direct Supabase) ───────────────────────────────────────────────

export const getCreditsBalance = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { balance: 0 };

  const { data } = await supabase
    .from('credits')
    .select('amount')
    .eq('user_id', user.id);

  const balance = (data || []).reduce((sum: number, row: any) => sum + row.amount, 0);
  return { balance };
};

export const addCreditsToAccount = async (amount: number, source = 'iap') => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase.from('credits').insert({
    user_id: user.id,
    amount,
    source,
  });
  if (error) throw new Error(error.message);
  return { success: true, amount };
};

export const useCredit = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase.from('credits').insert({
    user_id: user.id,
    amount: -1,
    source: 'usage',
  });
  if (error) throw new Error(error.message);
  return { success: true };
};

// ── Products (direct Supabase) ──────────────────────────────────────────────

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
  let query = supabase
    .from('products')
    .select('*')
    .eq('in_stock', true)
    .order('scraped_at', { ascending: false });

  if (params.q) query = query.ilike('name', `%${params.q}%`);
  if (params.category) query = query.eq('category', params.category);
  if (params.brand_id) query = query.eq('brand_id', params.brand_id);
  if (params.min_price) query = query.gte('price_gbp', params.min_price);
  if (params.max_price) query = query.lte('price_gbp', params.max_price);
  if (params.limit) query = query.limit(params.limit);
  else query = query.limit(20);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return { products: data || [] };
};

export const getBrands = async () => {
  const { data, error } = await supabase
    .from('products')
    .select('brand_id, brand_name')
    .order('brand_name');

  if (error) throw new Error(error.message);
  const unique = [...new Map((data || []).map((b: any) => [b.brand_id, b])).values()];
  return { brands: unique };
};

// ── Wardrobe AI (via Edge Function) ──────────────────────────────────────────

export const extractWardrobeMetadata = async (image_base64: string) => {
  return callEdgeFunction('ai-features', { action: 'extract-wardrobe-metadata', image_base64 });
};

export const getMixMatchSuggestion = async (data: { wardrobe_items: any[] }) => {
  return callEdgeFunction('ai-features', { action: 'mix-match', ...data });
};

// ── AI Features (via Edge Function) ─────────────────────────────────────────

export const generateOutfit = async (data: {
  occasion: string;
  mood: string;
  anchor_item?: object;
  wardrobe_summary?: object[];
}) => {
  return callEdgeFunction('ai-features', { action: 'outfit-generate', ...data });
};

export const sendChatMessage = async (data: {
  text?: string;
  image_base64?: string;
  conversation_history?: object[];
}) => {
  return callEdgeFunction('ai-features', { action: 'chat', ...data });
};

export const analyzeColorProfile = async (image_base64: string) => {
  return callEdgeFunction('ai-features', { action: 'color-analysis', image_base64 });
};

export const getExploreTranslations = async (category?: string) => {
  return callEdgeFunction('ai-features', { action: 'explore-translations', category });
};

// ── Referral System (direct Supabase) ───────────────────────────────────────

export interface ReferralCodeResponse {
  success: boolean;
  referral_code: string;
  claims: number;
}

export const getReferralCode = async (): Promise<ReferralCodeResponse> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: profile } = await supabase
    .from('profiles')
    .select('referral_code')
    .eq('id', user.id)
    .single();

  let code = profile?.referral_code;
  if (!code) {
    code = generateReferralCode();
    await supabase.from('profiles').update({ referral_code: code }).eq('id', user.id);
  }

  const { count } = await supabase
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .eq('referred_by', code);

  return { success: true, referral_code: code, claims: count || 0 };
};

export const claimReferralCode = async (code: string): Promise<{ success: boolean; message: string }> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  // Check if referral code exists
  const { data: referrer } = await supabase
    .from('profiles')
    .select('id')
    .eq('referral_code', code)
    .single();

  if (!referrer) return { success: false, message: 'Invalid referral code.' };
  if (referrer.id === user.id) return { success: false, message: 'Cannot use your own code.' };

  // Check if already referred
  const { data: self } = await supabase
    .from('profiles')
    .select('referred_by')
    .eq('id', user.id)
    .single();

  if (self?.referred_by) return { success: false, message: 'Already used a referral code.' };

  await supabase.from('profiles').update({ referred_by: code }).eq('id', user.id);

  // Give both users bonus credits
  await addCreditsToAccount(3, 'referral');

  return { success: true, message: 'Referral code applied! You received 3 bonus credits.' };
};

// ── Shop URL helper ─────────────────────────────────────────────────────────
export const openShopUrl = async (
  url?: string | null,
  _meta?: { productId?: string; brandId?: string; productName?: string },
): Promise<void> => {
  const trimmed = url?.trim() ?? '';
  const isValid = trimmed.startsWith('http://') || trimmed.startsWith('https://');

  if (!trimmed || !isValid) {
    Alert.alert('No shop link', 'A direct shop link isn\'t available for this item yet.');
    return;
  }

  // Add UTM params for tracking
  const separator = trimmed.includes('?') ? '&' : '?';
  const finalUrl = `${trimmed}${separator}utm_source=zeba&utm_medium=app`;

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
        Alert.alert('Cannot open link', 'This shop link could not be opened.');
      }
    } catch {
      Alert.alert('Cannot open link', 'This shop link could not be opened on your device.');
    }
  }
};

// Legacy default export (for profile.tsx that imports `api` default)
const api = { supabase };
export default api;
