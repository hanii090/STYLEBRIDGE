// services/supabase.ts — Supabase client for Zeba
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

// Create client without auth storage for SSR compatibility
// Auth storage will be set up on client-side after hydration
let _supabase: SupabaseClient | null = null;

export const getSupabase = (): SupabaseClient => {
  if (_supabase) return _supabase;
  
  // Check if we're in a browser environment
  const isBrowser = typeof window !== 'undefined';
  
  _supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      // Use localStorage on web, skip storage during SSR
      storage: isBrowser ? window.localStorage : undefined,
      autoRefreshToken: isBrowser,
      persistSession: isBrowser,
      detectSessionInUrl: false,
    },
  });
  
  return _supabase;
};

// For backward compatibility, export a proxy that calls getSupabase()
export const supabase = new Proxy({} as SupabaseClient, {
  get(_, prop) {
    return (getSupabase() as any)[prop];
  },
});
