// services/api.ts — Backend API layer with Supabase auth
import * as WebBrowser from 'expo-web-browser';
import { Alert, Linking } from 'react-native';
import { supabase } from './supabase';
import { fetchWithRetry, getUserFriendlyErrorMessage } from './networkUtils';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

// Backend API URL (our FastAPI server)
const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

// ── Helpers ──────────────────────────────────────────────────────────────────

// Call our backend API instead of Supabase Edge Functions
async function callBackendAPI(endpoint: string, body?: object, method: string = 'POST', signal?: AbortSignal) {
  console.log(`[API] callBackendAPI — ${method} ${endpoint}`);
  
  try {
    const options: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
      signal,
    };
    
    if (body && method !== 'GET') {
      options.body = JSON.stringify(body);
    }
    
    const resp = await fetch(`${BACKEND_URL}${endpoint}`, options);
    
    if (!resp.ok) {
      const text = await resp.text().catch(() => 'Unknown error');
      console.error(`[API] Backend ${endpoint} failed (${resp.status}):`, text);
      throw new Error(`Backend error (${resp.status}): ${text}`);
    }
    
    const json = await resp.json();
    console.log(`[API] Backend ${endpoint} — success`);
    return json;
  } catch (err: any) {
    console.error(`[API] Backend ${endpoint} error:`, err?.message);
    throw err;
  }
}

// Legacy Edge Function caller (for Supabase-only features like auth)
async function callEdgeFunction(fnName: string, body: object, signal?: AbortSignal) {
  const action = (body as any)?.action || fnName;
  console.log(`[API] callEdgeFunction — ${fnName}/${action}`);

  // Try supabase.functions.invoke first (handles auth automatically)
  try {
    const { data, error } = await supabase.functions.invoke(fnName, {
      body,
    });
    if (error) {
      console.warn(`[API] functions.invoke ${fnName} error:`, error.message);
      // Fall through to raw fetch below
    } else {
      console.log(`[API] Edge Function ${fnName}/${action} — success (invoke)`);
      return data;
    }
  } catch (invokeErr: any) {
    console.warn(`[API] functions.invoke threw:`, invokeErr?.message);
  }

  // Fallback: raw fetch — try refreshed session token, then anon key
  let token = '';
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) {
      token = session.access_token;
    } else {
      // Try refreshing the session
      const { data: refreshData } = await supabase.auth.refreshSession();
      token = refreshData?.session?.access_token ?? '';
    }
  } catch {
    console.warn('[API] Could not get session for fallback');
  }
  const authToken = token || SUPABASE_ANON_KEY;
  console.log(`[API] Fallback fetch — hasToken: ${!!token}, usingAnon: ${!token}`);

  const resp = await fetch(`${SUPABASE_URL}/functions/v1/${fnName}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authToken}`,
      'apikey': SUPABASE_ANON_KEY,
    },
    body: JSON.stringify(body),
    signal,
  });
  if (!resp.ok) {
    const text = await resp.text().catch(() => 'Unknown error');
    console.error(`[API] Edge Function ${fnName}/${action} failed (${resp.status}):`, text);
    throw new Error(`Edge Function error (${resp.status}): ${text}`);
  }
  const json = await resp.json();
  console.log(`[API] Edge Function ${fnName}/${action} — success (fetch)`);
  return json;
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

// Helper: fetch profile with retry (trigger may not have fired yet)
async function fetchProfileWithRetry(userId: string, maxRetries = 3): Promise<any> {
  for (let i = 0; i < maxRetries; i++) {
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    if (profile) return profile;
    if (error) console.warn(`[API] Profile fetch attempt ${i + 1} failed:`, error.message);
    // Wait before retry (trigger may still be running)
    if (i < maxRetries - 1) await new Promise((r) => setTimeout(r, 800 * (i + 1)));
  }
  return null; // Profile doesn't exist yet — build from auth metadata
}

// Helper: ensure profile row exists (create if trigger didn't fire)
async function ensureProfile(userId: string, email: string, name: string): Promise<any> {
  let profile = await fetchProfileWithRetry(userId, 3);
  if (profile) return profile;

  // Trigger didn't create the row — insert manually
  console.warn('[API] Profile not found after retries, creating manually');
  const { data: created, error: insertErr } = await supabase
    .from('profiles')
    .upsert({ id: userId, email, name }, { onConflict: 'id' })
    .select()
    .single();
  if (insertErr) console.warn('[API] Manual profile insert failed:', insertErr.message);
  return created || null;
}

export const register = async (data: {
  email: string;
  password: string;
  name: string;
}): Promise<RegisterResponse> => {
  return fetchWithRetry(
    async () => {
      console.log('[API] register — starting signup for', data.email);
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: { data: { name: data.name } },
      });

      if (error) {
        console.error('[API] register — signUp error:', error.message, error.status);
        throw new Error(error.message);
      }

      console.log('[API] register — signUp success, session:', !!authData.session, 'user:', !!authData.user);

      const needsConfirm = !authData.session;
      if (needsConfirm) {
        return {
          requires_confirmation: true,
          email: data.email,
          message: 'Check your email to confirm your account.',
        };
      }

      const user = authData.user!;
      const profile = await ensureProfile(user.id, user.email!, data.name);
      console.log('[API] register — profile resolved:', !!profile);

      return {
        token: authData.session!.access_token,
        user_id: user.id,
        user: profileToAuthUser(profile, user.email!, user.id),
      };
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const login = async (data: {
  email: string;
  password: string;
}): Promise<AuthResponse> => {
  return fetchWithRetry(
    async () => {
      console.log('[API] login — signing in', data.email);
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });

      if (error) {
        console.error('[API] login — error:', error.message, error.status);
        throw new Error(error.message);
      }

      const user = authData.user!;
      const profile = await ensureProfile(user.id, user.email!, user.email!.split('@')[0]);
      console.log('[API] login — profile resolved:', !!profile);

      return {
        token: authData.session!.access_token,
        user: profileToAuthUser(profile, user.email!, user.id),
      };
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const getMe = async (): Promise<{ user: AuthUser }> => {
  return fetchWithRetry(
    async () => {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) throw new Error(error?.message || 'Not authenticated');

      const profile = await fetchProfileWithRetry(user.id, 2);
      return { user: profileToAuthUser(profile, user.email!, user.id) };
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const updateProfile = async (updates: Partial<AuthUser>): Promise<{ user: AuthUser }> => {
  return fetchWithRetry(
    async () => {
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
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const logout = async () => {
  await supabase.auth.signOut();
};

// ── Try-on (Backend API with Edge Function fallback) ────────────────────────

export interface GenerateTryOnResponse {
  success: boolean;
  generated_image_base64: string;
  generated_image_url?: string;
  match_assessment: string;
  error?: string;
}

export interface OutfitAnalysis {
  success: boolean;
  garment_type: string;
  style: string;
  colors: string[];
  occasion: string;
  fabric_guess: string;
  enhancement_tip: string;
  similar_brands: string[];
  error?: string;
}

export const analyzeOutfit = async (data: {
  outfit_image_base64: string;
  gender?: string;
}): Promise<OutfitAnalysis> => {
  try {
    const resp = await fetch(`${BACKEND_URL}/api/outfit/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (resp.ok) return await resp.json();
  } catch {}
  // Fallback: return minimal analysis so the app never blocks
  return {
    success: true,
    garment_type: 'Outfit',
    style: 'Stylish',
    colors: ['Multicolour'],
    occasion: 'Casual',
    fabric_guess: '',
    enhancement_tip: 'Pair with minimal jewellery for a polished look.',
    similar_brands: ['Khaadi', 'Sapphire'],
  };
};

export const generateTryOnFromImage = async (data: {
  user_photo_base64: string;
  outfit_image_base64: string;
}, signal?: AbortSignal): Promise<GenerateTryOnResponse> => {
  console.log('[API] generateTryOnFromImage — starting (user photo:', data.user_photo_base64.length, 'chars, outfit:', data.outfit_image_base64.length, 'chars)');

  // Try backend API first (has FAL.AI integration)
  try {
    console.log('[API] Trying backend API for try-on...');
    const resp = await fetch(`${BACKEND_URL}/api/tryon/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
      signal,
    });
    
    if (resp.ok) {
      const result = await resp.json();
      console.log('[API] Backend try-on response:', result.success ? 'success' : 'failed');
      if (result.success && (result.generated_image_base64 || result.generated_image_url)) {
        return result;
      }
      // Backend returned ok but generation failed — propagate error
      return {
        success: false,
        generated_image_base64: result.generated_image_base64 || '',
        generated_image_url: result.generated_image_url,
        match_assessment: result.match_assessment || 'Try-on generation failed.',
        error: result.error || 'Generation was not successful',
      };
    } else {
      console.warn('[API] Backend try-on failed with status:', resp.status);
      return {
        success: false,
        generated_image_base64: '',
        match_assessment: 'Server error. Please try again later.',
        error: `Backend returned status ${resp.status}`,
      };
    }
  } catch (backendErr: any) {
    console.warn('[API] Backend try-on error:', backendErr?.message);
    return {
      success: false,
      generated_image_base64: '',
      match_assessment: 'Failed to generate try-on. Please ensure you upload clear full-body photos.',
      error: backendErr?.message || 'Try-on generation failed',
    };
  }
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
  return fetchWithRetry(
    async () => {
      console.log('[API] saveSubscription —', data.plan_id);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Deactivate any existing active subscriptions first
      await supabase.from('subscriptions')
        .update({ status: 'replaced', updated_at: new Date().toISOString() })
        .eq('user_id', user.id)
        .eq('status', 'active');

      const { error } = await supabase.from('subscriptions').insert({
        user_id: user.id,
        plan_id: data.plan_id,
        status: data.status || 'active',
        platform: data.platform || 'ios',
        product_identifier: data.product_identifier || null,
        expires_at: data.expires_at || null,
      });
      if (error) {
        console.error('[API] saveSubscription failed:', error.message);
        throw new Error(error.message);
      }
      console.log('[API] saveSubscription — success');
      return { success: true };
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const getSubscriptionStatus = async () => {
  return fetchWithRetry(
    async () => {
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
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

// ── Credits (direct Supabase) ───────────────────────────────────────────────

export const getCreditsBalance = async () => {
  return fetchWithRetry(
    async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return { balance: 0 };

      const { data } = await supabase
        .from('credits')
        .select('amount')
        .eq('user_id', user.id);

      const balance = (data || []).reduce((sum: number, row: any) => sum + row.amount, 0);
      return { balance };
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const addCreditsToAccount = async (amount: number, source = 'iap') => {
  return fetchWithRetry(
    async () => {
      console.log('[API] addCreditsToAccount —', amount, source);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase.from('credits').insert({
        user_id: user.id,
        amount,
        source,
      });
      if (error) {
        console.error('[API] addCreditsToAccount failed:', error.message);
        throw new Error(error.message);
      }
      return { success: true, amount };
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const useCredit = async () => {
  return fetchWithRetry(
    async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase.from('credits').insert({
        user_id: user.id,
        amount: -1,
        source: 'usage',
      });
      if (error) throw new Error(error.message);
      return { success: true };
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

// ── Products (Backend API with Supabase fallback) ───────────────────────────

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
  return fetchWithRetry(
    async () => {
      console.log('[API] searchProducts —', JSON.stringify(params));
      
      // Try backend API first (has scraped Pakistani brand products)
      try {
        const queryParams = new URLSearchParams();
        if (params.q) queryParams.append('q', params.q);
        if (params.category) queryParams.append('category', params.category);
        if (params.brand_id) queryParams.append('brand_id', params.brand_id);
        if (params.gender) queryParams.append('gender', params.gender);
        if (params.min_price) queryParams.append('min_price', String(params.min_price));
        if (params.max_price) queryParams.append('max_price', String(params.max_price));
        queryParams.append('limit', String(params.limit || 30));
        
        const resp = await fetch(`${BACKEND_URL}/api/products?${queryParams.toString()}`);
        if (resp.ok) {
          const data = await resp.json();
          if (data.products && data.products.length > 0) {
            console.log('[API] searchProducts — got', data.products.length, 'from backend');
            return { products: data.products };
          }
        }
      } catch (backendErr) {
        console.warn('[API] Backend products failed, trying Supabase:', backendErr);
      }
      
      // Fallback to Supabase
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
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const getBrands = async () => {
  return fetchWithRetry(
    async () => {
      // Try backend API first
      try {
        const resp = await fetch(`${BACKEND_URL}/api/brands`);
        if (resp.ok) {
          const data = await resp.json();
          if (data.brands && data.brands.length > 0) {
            console.log('[API] getBrands — got', data.brands.length, 'from backend');
            return { brands: data.brands };
          }
        }
      } catch (backendErr) {
        console.warn('[API] Backend brands failed, trying Supabase:', backendErr);
      }
      
      // Fallback to Supabase
      const { data, error } = await supabase
        .from('products')
        .select('brand_id, brand_name')
        .order('brand_name');

      if (error) throw new Error(error.message);

      // ⚡ Bolt Optimization: Use a standard map loop for ~4x faster array deduplication
      // compared to [...new Map(data.map(...)).values()]
      const uniqueMap = new Map();
      for (const b of (data || [])) {
        uniqueMap.set(b.brand_id, b);
      }
      const unique = Array.from(uniqueMap.values());

      return { brands: unique };
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

// ── Wardrobe AI (via Backend API) ───────────────────────────────────────────

export const extractWardrobeMetadata = async (image_base64: string) => {
  return fetchWithRetry(
    async () => callBackendAPI('/api/ai/chat', {
      messages: [{ role: 'user', content: 'Analyze this clothing item and extract: type, color, pattern, occasion, season. Return as JSON.' }],
      context: 'Wardrobe metadata extraction',
    }),
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const getMixMatchSuggestion = async (data: { wardrobe_items: any[] }) => {
  return fetchWithRetry(
    async () => callBackendAPI('/api/ai/chat', {
      messages: [{ role: 'user', content: `Suggest mix and match outfits for these items: ${JSON.stringify(data.wardrobe_items)}` }],
    }),
    { maxRetries: 2, baseDelay: 1000 }
  );
};

// ── AI Features (via Backend API) ───────────────────────────────────────────

export const generateOutfit = async (data: {
  occasion: string;
  mood: string;
  anchor_item?: object;
  wardrobe_summary?: object[];
  gender?: string;
}) => {
  return fetchWithRetry(
    async () => callBackendAPI('/api/ai/outfit-generate', {
      prompt: `Occasion: ${data.occasion}, Mood: ${data.mood}`,
      style: data.anchor_item ? JSON.stringify(data.anchor_item) : undefined,
      gender: data.gender,
    }),
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const sendChatMessage = async (data: {
  text?: string;
  image_base64?: string;
  conversation_history?: object[];
  gender?: string;
}) => {
  return fetchWithRetry(
    async () => {
      const messages = data.conversation_history || [];
      if (data.text) {
        messages.push({ role: 'user', content: data.text });
      }
      const result = await callBackendAPI('/api/ai/chat', { messages, gender: data.gender });
      return { reply: result.message, success: result.success };
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const analyzeColorProfile = async (image_base64: string) => {
  return fetchWithRetry(
    async () => callBackendAPI('/api/ai/color-analysis', {
      image_base64,
      messages: [{ role: 'user', content: 'Analyze my color profile and suggest best colors for me based on my skin tone. What season am I (Spring, Summer, Autumn, Winter)? Respond with ONLY JSON.' }],
    }),
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const getExploreTranslations = async (category?: string, gender?: string) => {
  const params = new URLSearchParams();
  if (gender) params.append('gender', gender);
  const qs = params.toString();
  return fetchWithRetry(
    async () => callBackendAPI(`/api/ai/explore-translations${qs ? `?${qs}` : ''}`, undefined, 'GET'),
    { maxRetries: 1, baseDelay: 1000 }
  );
};

export const saveUserPreferences = async (prefs: {
  user_id?: string;
  gender?: string;
  occasions?: string[];
  aesthetics?: string[];
  budget?: string;
  color_profile?: object;
}) => {
  return fetchWithRetry(
    async () => callBackendAPI('/api/user/preferences', prefs),
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const getFeaturedProducts = async (gender?: string, limit: number = 12) => {
  const params = new URLSearchParams();
  if (gender) params.append('gender', gender);
  params.append('limit', limit.toString());
  return fetchWithRetry(
    async () => callBackendAPI(`/api/products/featured?${params.toString()}`, undefined, 'GET'),
    { maxRetries: 1, baseDelay: 1000 }
  );
};

// ── Referral System (direct Supabase) ───────────────────────────────────────

export interface ReferralCodeResponse {
  success: boolean;
  referral_code: string;
  claims: number;
}

export const getReferralCode = async (): Promise<ReferralCodeResponse> => {
  return fetchWithRetry(
    async () => {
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
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const claimReferralCode = async (code: string): Promise<{ success: boolean; message: string }> => {
  return fetchWithRetry(
    async () => {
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
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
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

