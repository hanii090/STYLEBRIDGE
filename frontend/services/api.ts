// services/api.ts — Supabase-only backend (no Railway)
import * as WebBrowser from 'expo-web-browser';
import { Alert, Linking } from 'react-native';
import { supabase } from './supabase';
import { fetchWithRetry, getUserFriendlyErrorMessage } from './networkUtils';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

// ── Demo fallback products (shown when Supabase has no data yet) ─────────────
const DEMO_PRODUCTS = [
  { product_id: 'demo_khaadi_001', name: 'Embroidered Lawn 3-Piece Suit', brand_id: 'khaadi', brand_name: 'Khaadi', category: 'women', price_pkr: 7990, price_gbp: 22.99, images: ['https://pk.khaadi.com/media/catalog/product/k/j/kj240109-green-01.jpg'], shop_url: 'https://pk.khaadi.com/ready-to-wear/women', in_stock: true, occasion_tags: ['Casual', 'Eid', 'Summer'], colors: ['Green', 'White'], fabric: 'Lawn' },
  { product_id: 'demo_sapphire_001', name: 'Printed Cambric Suit', brand_id: 'sapphire', brand_name: 'Sapphire', category: 'women', price_pkr: 6490, price_gbp: 18.99, images: ['https://pk.sapphireonline.pk/cdn/shop/products/01_1.jpg'], shop_url: 'https://pk.sapphireonline.pk/women/ready-to-wear', in_stock: true, occasion_tags: ['Casual', 'Summer'], colors: ['Pink', 'White'], fabric: 'Cambric' },
  { product_id: 'demo_maria_b_001', name: 'Luxury Chiffon Formal', brand_id: 'maria_b', brand_name: 'Maria.B', category: 'women', price_pkr: 24990, price_gbp: 72.99, images: ['https://www.mariab.pk/cdn/shop/products/MPC-23-401-Wine-01.jpg'], shop_url: 'https://www.mariab.pk/collections/ready-to-wear', in_stock: true, occasion_tags: ['Formal', 'Wedding', 'Party'], colors: ['Wine', 'Gold'], fabric: 'Chiffon' },
  { product_id: 'demo_sana_safinaz_001', name: 'Embroidered Silk Tunic', brand_id: 'sana_safinaz', brand_name: 'Sana Safinaz', category: 'women', price_pkr: 12990, price_gbp: 37.99, images: ['https://www.sanasafinaz.com/cdn/shop/products/H231-003A-AG-01.jpg'], shop_url: 'https://www.sanasafinaz.com/collections/ready-to-wear', in_stock: true, occasion_tags: ['Formal', 'Eid', 'Party'], colors: ['Teal', 'Gold'], fabric: 'Silk' },
  { product_id: 'demo_limelight_001', name: 'Cotton Net Kurti', brand_id: 'limelight', brand_name: 'Limelight', category: 'women', price_pkr: 3490, price_gbp: 9.99, images: ['https://www.limelight.pk/cdn/shop/products/P4396-SLB-BLU-01.jpg'], shop_url: 'https://www.limelight.pk/pret', in_stock: true, occasion_tags: ['Casual', 'Office'], colors: ['Blue'], fabric: 'Cotton Net' },
  { product_id: 'demo_outfitters_001', name: "Men's Kurta Pajama Set", brand_id: 'outfitters', brand_name: 'Outfitters', category: 'men', price_pkr: 5990, price_gbp: 17.99, images: ['https://outfitters.com.pk/cdn/shop/products/F0435106-213-01.jpg'], shop_url: 'https://outfitters.com.pk/collections/men', in_stock: true, occasion_tags: ['Casual', 'Eid'], colors: ['White'], fabric: 'Cotton' },
  { product_id: 'demo_edenrobe_001', name: 'Embroidered Kameez Shalwar', brand_id: 'edenrobe', brand_name: 'Edenrobe', category: 'men', price_pkr: 7990, price_gbp: 22.99, images: ['https://cdn.shopify.com/s/files/1/0841/3796/7889/files/EMTKS6-41249_9_thumbnail.webp'], shop_url: 'https://www.edenrobe.com/collections/men', in_stock: true, occasion_tags: ['Formal', 'Eid', 'Wedding'], colors: ['Navy'], fabric: 'Cotton' },
  { product_id: 'demo_khaadi_m001', name: "Men's Embroidered Kameez Shalwar", brand_id: 'khaadi', brand_name: 'Khaadi', category: 'men', price_pkr: 6990, price_gbp: 19.99, images: ['https://pk.khaadi.com/media/catalog/product/k/m/km240201-white-01.jpg'], shop_url: 'https://pk.khaadi.com/men/kameez-shalwar.html', in_stock: true, occasion_tags: ['Eid', 'Formal', 'Wedding'], colors: ['Off White', 'Gold'], fabric: 'Cotton' },
  { product_id: 'demo_gul_ahmed_001', name: 'Jacquard Embroidered Kameez', brand_id: 'gul_ahmed', brand_name: 'Gul Ahmed', category: 'women', price_pkr: 8990, price_gbp: 25.99, images: ['https://www.gulahmedshop.com/media/catalog/product/w/g/wgs-32156_1.jpg'], shop_url: 'https://www.gulahmedshop.com/women/ready-to-wear.html', in_stock: true, occasion_tags: ['Formal', 'Wedding', 'Eid'], colors: ['Maroon'], fabric: 'Jacquard' },
  { product_id: 'demo_alkaram_001', name: 'Printed Lawn 2-Piece', brand_id: 'alkaram', brand_name: 'Alkaram Studio', category: 'women', price_pkr: 5490, price_gbp: 15.99, images: ['https://www.alkaramstudio.com/media/catalog/product/s/s/ss-04-24-blue-01.jpg'], shop_url: 'https://www.alkaramstudio.com/women/ready-to-wear', in_stock: true, occasion_tags: ['Casual', 'Summer'], colors: ['Blue', 'Yellow'], fabric: 'Lawn' },
  { product_id: 'demo_nishat_001', name: 'Digital Printed Kurta', brand_id: 'nishat_linen', brand_name: 'Nishat Linen', category: 'women', price_pkr: 3990, price_gbp: 11.99, images: ['https://nishatlinen.com/cdn/shop/products/42401143-Pink-01.jpg'], shop_url: 'https://nishatlinen.com/collections/women-ready-to-wear', in_stock: true, occasion_tags: ['Casual', 'Office'], colors: ['Pink'], fabric: 'Cotton' },
  { product_id: 'demo_bonanza_001', name: 'Printed Lawn 3-Piece', brand_id: 'bonanza_satrangi', brand_name: 'Bonanza Satrangi', category: 'women', price_pkr: 4290, price_gbp: 12.99, images: ['https://bonanzasatrangi.com/cdn/shop/products/D2341L-MNT-01.jpg'], shop_url: 'https://bonanzasatrangi.com/collections/women-stitched', in_stock: true, occasion_tags: ['Casual', 'Summer'], colors: ['Mint'], fabric: 'Lawn' },
];

const DEMO_BRANDS = [
  { id: 'khaadi', name: 'Khaadi', logo: 'https://pk.khaadi.com/media/logo/stores/1/khaadi-logo.svg', product_count: 2 },
  { id: 'sapphire', name: 'Sapphire', logo: 'https://pk.sapphireonline.pk/media/logo/stores/1/sapphire.svg', product_count: 1 },
  { id: 'maria_b', name: 'Maria.B', logo: 'https://www.mariab.pk/cdn/shop/files/mariab-logo.svg', product_count: 1 },
  { id: 'sana_safinaz', name: 'Sana Safinaz', logo: 'https://www.sanasafinaz.com/cdn/shop/files/logo.svg', product_count: 1 },
  { id: 'limelight', name: 'Limelight', logo: 'https://www.limelight.pk/cdn/shop/files/Logo.svg', product_count: 1 },
  { id: 'outfitters', name: 'Outfitters', logo: 'https://outfitters.com.pk/cdn/shop/files/logo.svg', product_count: 1 },
  { id: 'edenrobe', name: 'Edenrobe', logo: 'https://www.edenrobe.com/cdn/shop/files/logo.svg', product_count: 1 },
  { id: 'gul_ahmed', name: 'Gul Ahmed', logo: 'https://www.gulahmedshop.com/media/logo/stores/1/ideas-logo.png', product_count: 1 },
  { id: 'alkaram', name: 'Alkaram Studio', logo: 'https://www.alkaramstudio.com/media/logo/stores/1/logo.png', product_count: 1 },
  { id: 'nishat_linen', name: 'Nishat Linen', logo: 'https://nishatlinen.com/cdn/shop/files/logo.svg', product_count: 1 },
  { id: 'bonanza_satrangi', name: 'Bonanza Satrangi', logo: 'https://bonanzasatrangi.com/cdn/shop/files/logo.svg', product_count: 1 },
];

// ── Helpers ──────────────────────────────────────────────────────────────────

async function callEdgeFunction(fnName: string, body: object, signal?: AbortSignal) {
  const action = (body as any)?.action || fnName;
  console.log(`[API] callEdgeFunction — ${fnName}/${action}`);

  // Try supabase.functions.invoke first (handles auth automatically)
  try {
    const { data, error } = await supabase.functions.invoke(fnName, { body });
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

  // Fallback: raw fetch with auth token
  let token = '';
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) {
      token = session.access_token;
    } else {
      const { data: refreshData } = await supabase.auth.refreshSession();
      token = refreshData?.session?.access_token ?? '';
    }
  } catch {
    console.warn('[API] Could not get session for fallback');
  }
  const authToken = token || SUPABASE_ANON_KEY;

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

async function fetchProfileWithRetry(userId: string, maxRetries = 3): Promise<any> {
  for (let i = 0; i < maxRetries; i++) {
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    if (profile) return profile;
    if (error) console.warn(`[API] Profile fetch attempt ${i + 1} failed:`, error.message);
    if (i < maxRetries - 1) await new Promise((r) => setTimeout(r, 800 * (i + 1)));
  }
  return null;
}

async function ensureProfile(userId: string, email: string, name: string): Promise<any> {
  let profile = await fetchProfileWithRetry(userId, 3);
  if (profile) return profile;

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

// ── Try-on (Supabase Edge Function) ─────────────────────────────────────────

export interface GenerateTryOnResponse {
  success: boolean;
  generated_image_base64: string;
  generated_image_url?: string;
  match_assessment: string;
  error?: string;
}

export const generateTryOnFromImage = async (data: {
  user_photo_base64: string;
  outfit_image_base64: string;
}, signal?: AbortSignal): Promise<GenerateTryOnResponse> => {
  console.log('[API] generateTryOnFromImage — calling edge function');
  try {
    const result = await callEdgeFunction('tryon-generate', {
      user_photo_base64: data.user_photo_base64,
      outfit_image_base64: data.outfit_image_base64,
    }, signal);

    if (result?.success && (result.generated_image_base64 || result.generated_image_url)) {
      return result;
    }
    return {
      success: false,
      generated_image_base64: result?.generated_image_base64 || '',
      match_assessment: result?.match_assessment || 'Try-on generation failed.',
      error: result?.error || 'Generation was not successful',
    };
  } catch (err: any) {
    console.warn('[API] generateTryOnFromImage error:', err?.message);
    return {
      success: false,
      generated_image_base64: '',
      match_assessment: 'Failed to generate try-on. Please ensure you upload clear full-body photos.',
      error: err?.message || 'Try-on generation failed',
    };
  }
};

// ── Outfit Analysis (Supabase Edge Function) ─────────────────────────────────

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
    const result = await callEdgeFunction('ai-features', {
      action: 'outfit-analyze',
      outfit_image_base64: data.outfit_image_base64,
      gender: data.gender,
    });
    return {
      success: true,
      garment_type: result?.garment_type || 'Outfit',
      style: result?.style || 'Stylish',
      colors: result?.colors || ['Multicolour'],
      occasion: result?.occasion || 'Casual',
      fabric_guess: result?.fabric || '',
      enhancement_tip: result?.enhancement_tip || 'Pair with minimal jewellery for a polished look.',
      similar_brands: result?.similar_brands || ['Khaadi', 'Sapphire'],
    };
  } catch {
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

// ── Products (direct Supabase with demo fallback) ───────────────────────────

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

      let query = supabase
        .from('products')
        .select('*')
        .eq('in_stock', true)
        .order('scraped_at', { ascending: false });

      const cat = params.category || params.gender;
      if (params.q) query = query.ilike('name', `%${params.q}%`);
      if (cat) query = query.eq('category', cat);
      if (params.brand_id) query = query.eq('brand_id', params.brand_id);
      if (params.min_price) query = query.gte('price_gbp', params.min_price);
      if (params.max_price) query = query.lte('price_gbp', params.max_price);
      query = query.limit(params.limit || 30);

      const { data, error } = await query;
      if (error) throw new Error(error.message);

      if (data && data.length > 0) {
        console.log('[API] searchProducts — got', data.length, 'from Supabase');
        return { products: data };
      }

      // Demo fallback when DB is empty
      let source = DEMO_PRODUCTS.slice();
      if (params.q) source = source.filter(p => p.name.toLowerCase().includes(params.q!.toLowerCase()) || p.brand_name.toLowerCase().includes(params.q!.toLowerCase()));
      if (cat) source = source.filter(p => p.category.toLowerCase() === cat.toLowerCase());
      if (params.brand_id) source = source.filter(p => p.brand_id === params.brand_id);
      return { products: source.slice(0, params.limit || 30) };
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const getBrands = async () => {
  return fetchWithRetry(
    async () => {
      const { data, error } = await supabase
        .from('products')
        .select('brand_id, brand_name')
        .eq('in_stock', true)
        .order('brand_name');

      if (error) throw new Error(error.message);

      if (data && data.length > 0) {
        const uniqueMap = new Map();
        for (const b of data) {
          if (!uniqueMap.has(b.brand_id)) {
            uniqueMap.set(b.brand_id, { id: b.brand_id, name: b.brand_name, product_count: 0 });
          }
          uniqueMap.get(b.brand_id).product_count++;
        }
        return { brands: Array.from(uniqueMap.values()) };
      }

      return { brands: DEMO_BRANDS };
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const getFeaturedProducts = async (gender?: string, limit: number = 12) => {
  return fetchWithRetry(
    async () => {
      let query = supabase
        .from('products')
        .select('*')
        .eq('in_stock', true)
        .order('scraped_at', { ascending: false })
        .limit(100);

      if (gender) query = query.eq('category', gender);

      const { data, error } = await query;
      if (error) throw new Error(error.message);

      if (data && data.length > 0) {
        // Shuffle for variety
        const shuffled = [...data].sort(() => Math.random() - 0.5);
        return { products: shuffled.slice(0, limit), total: data.length };
      }

      // Demo fallback
      let source = DEMO_PRODUCTS.slice();
      if (gender) {
        const filtered = source.filter(p => p.category === gender);
        source = filtered.length > 0 ? filtered : source;
      }
      const shuffled = [...source].sort(() => Math.random() - 0.5);
      return { products: shuffled.slice(0, limit), total: source.length };
    },
    { maxRetries: 1, baseDelay: 1000 }
  );
};

// ── Wardrobe AI (Supabase Edge Functions) ────────────────────────────────────

export const extractWardrobeMetadata = async (image_base64: string) => {
  return fetchWithRetry(
    async () => {
      const result = await callEdgeFunction('ai-features', {
        action: 'extract-wardrobe-metadata',
        image_base64,
      });
      return result;
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const getMixMatchSuggestion = async (data: { wardrobe_items: any[] }) => {
  return fetchWithRetry(
    async () => {
      const result = await callEdgeFunction('ai-features', {
        action: 'mix-match',
        wardrobe_items: data.wardrobe_items,
      });
      return result;
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

// ── AI Features (Supabase Edge Functions) ───────────────────────────────────

export const generateOutfit = async (data: {
  occasion: string;
  mood: string;
  anchor_item?: object;
  wardrobe_summary?: object[];
  gender?: string;
}) => {
  return fetchWithRetry(
    async () => callEdgeFunction('ai-features', {
      action: 'outfit-generate',
      occasion: data.occasion,
      mood: data.mood,
      anchor_item: data.anchor_item,
      wardrobe_summary: data.wardrobe_summary,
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
      const result = await callEdgeFunction('ai-features', {
        action: 'chat',
        text: data.text,
        image_base64: data.image_base64,
        conversation_history: data.conversation_history,
      });
      return { reply: result?.reply, success: result?.success };
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const analyzeColorProfile = async (image_base64: string) => {
  return fetchWithRetry(
    async () => callEdgeFunction('ai-features', {
      action: 'color-analysis',
      image_base64,
    }),
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const getExploreTranslations = async (category?: string, gender?: string) => {
  // Edge Function requires a valid user JWT — skip if not authenticated
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) {
      console.log('[API] getExploreTranslations — no session, returning empty');
      return { translations: [] };
    }
  } catch {
    return { translations: [] };
  }
  return fetchWithRetry(
    async () => callEdgeFunction('ai-features', {
      action: 'explore-translations',
      category,
      gender,
    }),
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
    async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const updates: Record<string, any> = {};
      if (prefs.gender !== undefined) updates.gender = prefs.gender;
      if (prefs.occasions !== undefined) updates.style_preferences = prefs.occasions;
      if (prefs.color_profile !== undefined) updates.color_profile = prefs.color_profile;

      const { error } = await supabase.from('profiles').update(updates).eq('id', user.id);
      if (error) throw new Error(error.message);
      return { success: true };
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

// ── Analytics (direct Supabase) ─────────────────────────────────────────────

export const trackEvent = async (event_name: string, properties?: object, session_id?: string) => {
  try {
    await supabase.from('analytics_events').insert({
      event_name,
      properties: properties || {},
      session_id: session_id || null,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    // Never throw on analytics — non-critical
    console.warn('[API] trackEvent failed silently:', err);
  }
};

// ── Wardrobe Items (direct Supabase) ─────────────────────────────────────────

export interface WardrobeItem {
  id?: string;
  user_id?: string;
  name?: string;
  image_url?: string;
  category?: string;
  color?: string;
  color_hex?: string;
  pattern?: string;
  fabric?: string;
  occasion?: string[];
  season?: string[];
  style_tags?: string[];
  metadata?: object;
  created_at?: string;
}

export const saveWardrobeItem = async (item: WardrobeItem) => {
  return fetchWithRetry(
    async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('wardrobe_items')
        .insert({ ...item, user_id: user.id })
        .select()
        .single();
      if (error) throw new Error(error.message);
      return { success: true, item: data };
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const getWardrobeItems = async (category?: string) => {
  return fetchWithRetry(
    async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return { items: [] };

      let query = supabase
        .from('wardrobe_items')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (category) query = query.eq('category', category);

      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return { items: data || [] };
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const deleteWardrobeItem = async (id: string) => {
  return fetchWithRetry(
    async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('wardrobe_items')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) throw new Error(error.message);
      return { success: true };
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

// ── Try-On History (direct Supabase) ─────────────────────────────────────────

export interface TryOnHistoryItem {
  id?: string;
  user_id?: string;
  user_photo_url?: string;
  outfit_image_url?: string;
  result_image_url?: string;
  outfit_name?: string;
  brand?: string;
  created_at?: string;
}

export const saveTryOnHistory = async (item: Omit<TryOnHistoryItem, 'id' | 'user_id' | 'created_at'>) => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from('tryon_history').insert({ ...item, user_id: user.id });
  } catch (err) {
    // Non-critical — don't block the app
    console.warn('[API] saveTryOnHistory failed:', err);
  }
};

export const getTryOnHistory = async (limit = 20) => {
  return fetchWithRetry(
    async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return { history: [] };

      const { data, error } = await supabase
        .from('tryon_history')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw new Error(error.message);
      return { history: data || [] };
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

// ── Saved Outfits (direct Supabase) ──────────────────────────────────────────

export interface SavedOutfit {
  id?: string;
  user_id?: string;
  name?: string;
  outfit_data: object;
  occasion?: string;
  notes?: string;
  created_at?: string;
}

export const saveOutfit = async (outfit: Omit<SavedOutfit, 'id' | 'user_id' | 'created_at'>) => {
  return fetchWithRetry(
    async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('saved_outfits')
        .insert({ ...outfit, user_id: user.id })
        .select()
        .single();
      if (error) throw new Error(error.message);
      return { success: true, outfit: data };
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const getSavedOutfits = async () => {
  return fetchWithRetry(
    async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return { outfits: [] };

      const { data, error } = await supabase
        .from('saved_outfits')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return { outfits: data || [] };
    },
    { maxRetries: 2, baseDelay: 1000 }
  );
};

export const deleteSavedOutfit = async (id: string) => {
  return fetchWithRetry(
    async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('saved_outfits')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) throw new Error(error.message);
      return { success: true };
    },
    { maxRetries: 2, baseDelay: 1000 }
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

      const { data: referrer } = await supabase
        .from('profiles')
        .select('id')
        .eq('referral_code', code)
        .single();

      if (!referrer) return { success: false, message: 'Invalid referral code.' };
      if (referrer.id === user.id) return { success: false, message: 'Cannot use your own code.' };

      const { data: self } = await supabase
        .from('profiles')
        .select('referred_by')
        .eq('id', user.id)
        .single();

      if (self?.referred_by) return { success: false, message: 'Already used a referral code.' };

      await supabase.from('profiles').update({ referred_by: code }).eq('id', user.id);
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
