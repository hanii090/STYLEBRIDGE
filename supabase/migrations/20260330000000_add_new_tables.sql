-- Migration: Add wardrobe_items, tryon_history, saved_outfits tables
-- Run in Supabase Dashboard → SQL Editor

-- ── wardrobe_items: persist user wardrobe across sessions ────────────────────
CREATE TABLE IF NOT EXISTS wardrobe_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT,
  image_url TEXT,
  category TEXT,  -- top, bottom, dress, outerwear, shoes, accessories, kurta, kameez, dupatta
  color TEXT,
  color_hex TEXT,
  pattern TEXT,
  fabric TEXT,
  occasion TEXT[],
  season TEXT[],
  style_tags TEXT[],
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE wardrobe_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own wardrobe" ON wardrobe_items
  FOR ALL USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_wardrobe_user ON wardrobe_items(user_id);
CREATE INDEX IF NOT EXISTS idx_wardrobe_category ON wardrobe_items(user_id, category);

-- ── tryon_history: save every try-on result ──────────────────────────────────
CREATE TABLE IF NOT EXISTS tryon_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_photo_url TEXT,
  outfit_image_url TEXT,
  result_image_url TEXT,
  outfit_name TEXT,
  brand TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE tryon_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own tryon history" ON tryon_history
  FOR ALL USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_tryon_user ON tryon_history(user_id, created_at DESC);

-- ── saved_outfits: bookmark AI-generated outfit suggestions ──────────────────
CREATE TABLE IF NOT EXISTS saved_outfits (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT,
  outfit_data JSONB NOT NULL,
  occasion TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE saved_outfits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage saved outfits" ON saved_outfits
  FOR ALL USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_saved_outfits_user ON saved_outfits(user_id);

-- ── Fix analytics_events RLS: allow authenticated users to insert ────────────
-- (Previously was service_role only, which broke frontend direct calls)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'analytics_events'
      AND policyname = 'Authenticated users insert events'
  ) THEN
    CREATE POLICY "Authenticated users insert events" ON analytics_events
      FOR INSERT TO authenticated WITH CHECK (true);
  END IF;
END $$;
