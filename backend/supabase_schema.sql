-- Run this in Supabase Dashboard → SQL Editor
-- Creates the products table for Zeba fashion data

CREATE TABLE IF NOT EXISTS public.products (
  product_id   text         PRIMARY KEY,
  name         text         NOT NULL,
  brand_id     text         NOT NULL,
  brand_name   text         NOT NULL,
  category     text         NOT NULL,          -- 'women' or 'men'
  price_pkr    numeric,
  price_gbp    numeric,
  images       text[]       DEFAULT '{}',
  shop_url     text         DEFAULT '',
  in_stock     boolean      DEFAULT true,
  occasion_tags text[]      DEFAULT '{}',
  colors       text[]       DEFAULT '{}',
  fabric       text,
  scraped_at   timestamptz  DEFAULT now()
);

-- Index for fast gender/category filtering
CREATE INDEX IF NOT EXISTS products_category_idx ON public.products (category);
-- Index for brand filtering
CREATE INDEX IF NOT EXISTS products_brand_idx   ON public.products (brand_id);
-- Index for sort by newest
CREATE INDEX IF NOT EXISTS products_scraped_idx ON public.products (scraped_at DESC);

-- Row Level Security: allow public read, service role write
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- Policy: anyone can read products (needed for anon frontend queries)
CREATE POLICY "products_public_read"
  ON public.products FOR SELECT
  USING (true);

-- Policy: service role (backend) can insert/update/delete
CREATE POLICY "products_service_write"
  ON public.products FOR ALL
  USING (auth.role() = 'service_role');

-- ─── Analytics Events ────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.analytics_events (
  id           bigserial    PRIMARY KEY,
  event_name   text         NOT NULL,
  properties   jsonb        DEFAULT '{}',
  session_id   text,
  timestamp    timestamptz  DEFAULT now()
);

CREATE INDEX IF NOT EXISTS analytics_events_name_idx ON public.analytics_events (event_name);
CREATE INDEX IF NOT EXISTS analytics_events_time_idx ON public.analytics_events (timestamp DESC);

ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

-- Service role writes; no public read (analytics is private)
CREATE POLICY "analytics_service_all"
  ON public.analytics_events FOR ALL
  USING (auth.role() = 'service_role');

-- ─── Profiles (Supabase Auth creates this via trigger) ───────────────────────
-- If your profiles table does not exist, run this:

CREATE TABLE IF NOT EXISTS public.profiles (
  id                uuid         PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email             text,
  name              text,
  gender            text,
  style_preferences text[]       DEFAULT '{}',
  size              text,
  color_profile     jsonb,
  style_profile     jsonb,
  referral_code     text,
  referred_by       text,
  created_at        timestamptz  DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Users can read/write their own profile
CREATE POLICY "profiles_self_rw"
  ON public.profiles FOR ALL
  USING (auth.uid() = id);

-- Service role can manage all profiles
CREATE POLICY "profiles_service_all"
  ON public.profiles FOR ALL
  USING (auth.role() = 'service_role');

-- Auto-create profile on signup (run as superuser / SQL editor)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
