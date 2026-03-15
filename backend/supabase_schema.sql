-- ─────────────────────────────────────────────────────────────────────────────
-- StyleBridge — Supabase PostgreSQL Schema
-- Run this in your Supabase SQL Editor (Dashboard → SQL Editor → New query)
-- ─────────────────────────────────────────────────────────────────────────────

-- Enable helpful extensions
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "unaccent";

-- ── Users ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id               TEXT PRIMARY KEY,
    email            TEXT UNIQUE NOT NULL,
    name             TEXT NOT NULL,
    password_hash    TEXT NOT NULL,
    style_preferences JSONB DEFAULT '[]'::jsonb,
    size             TEXT,
    member_since     TEXT,
    color_profile    JSONB,
    style_profile    JSONB,
    created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- Referral system columns (add if not present)
ALTER TABLE users ADD COLUMN IF NOT EXISTS referral_code TEXT UNIQUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS referred_by   TEXT;

CREATE INDEX IF NOT EXISTS idx_users_email         ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_referral_code ON users(referral_code);

-- ── Translations (analyzed outfit results) ───────────────────────────────────
CREATE TABLE IF NOT EXISTS translations (
    id               TEXT PRIMARY KEY,
    user_id          TEXT REFERENCES users(id) ON DELETE CASCADE,
    title            TEXT NOT NULL,
    direction        TEXT NOT NULL,
    vibes            JSONB DEFAULT '[]'::jsonb,
    source_image     TEXT,
    translated_items JSONB DEFAULT '[]'::jsonb,
    cultural_context TEXT,
    product_matches  JSONB DEFAULT '[]'::jsonb,
    created_at       TEXT,
    created_at_ts    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_translations_user_id  ON translations(user_id);
CREATE INDEX IF NOT EXISTS idx_translations_created  ON translations(created_at_ts DESC);

-- ── Saved Translations (user bookmarks) ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS saved_translations (
    id               TEXT PRIMARY KEY,
    user_id          TEXT,
    title            TEXT,
    direction        TEXT,
    vibes            JSONB DEFAULT '[]'::jsonb,
    source_image     TEXT,
    translated_items JSONB DEFAULT '[]'::jsonb,
    cultural_context TEXT,
    product_matches  JSONB DEFAULT '[]'::jsonb,
    created_at       TEXT,
    saved_at         TEXT,
    saved_at_ts      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_saved_user_id ON saved_translations(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_at      ON saved_translations(saved_at_ts DESC);

-- ── Products (scraped catalogue) ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
    id           TEXT PRIMARY KEY,
    shopify_id   TEXT,
    brand_id     TEXT NOT NULL,
    brand_name   TEXT,
    brand_tier   INTEGER DEFAULT 1,
    name         TEXT NOT NULL,
    category     TEXT,
    subcategory  TEXT,
    tags         JSONB DEFAULT '[]'::jsonb,
    color_hex    TEXT,
    color_name   TEXT,
    fabric       TEXT,
    occasion_tags JSONB DEFAULT '[]'::jsonb,
    price_gbp    DECIMAL(10,2),
    price_raw    TEXT,
    images       JSONB DEFAULT '[]'::jsonb,
    shop_url     TEXT,
    in_stock     BOOLEAN DEFAULT TRUE,
    scraped_at   TEXT,
    UNIQUE(shopify_id, brand_id)
);

CREATE INDEX IF NOT EXISTS idx_products_brand_id     ON products(brand_id);
CREATE INDEX IF NOT EXISTS idx_products_category     ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_price        ON products(price_gbp);
CREATE INDEX IF NOT EXISTS idx_products_in_stock     ON products(in_stock);
CREATE INDEX IF NOT EXISTS idx_products_name_trgm    ON products USING GIN (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_occasion     ON products USING GIN (occasion_tags);
CREATE INDEX IF NOT EXISTS idx_products_tags         ON products USING GIN (tags);

-- ── Status Checks (legacy health ping) ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS status_checks (
    id           TEXT PRIMARY KEY,
    client_name  TEXT NOT NULL,
    timestamp    TIMESTAMPTZ DEFAULT NOW()
);

-- ── Row Level Security (disabled for server-side service key access) ──────────
-- The backend uses the service role key which bypasses RLS.
-- If you want RLS for client-side access, enable it per table and add policies.
ALTER TABLE users              DISABLE ROW LEVEL SECURITY;
ALTER TABLE translations       DISABLE ROW LEVEL SECURITY;
ALTER TABLE saved_translations DISABLE ROW LEVEL SECURITY;
ALTER TABLE products           DISABLE ROW LEVEL SECURITY;
ALTER TABLE status_checks      DISABLE ROW LEVEL SECURITY;
