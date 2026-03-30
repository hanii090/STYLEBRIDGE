-- Run this in Supabase Dashboard → SQL Editor
-- Safe to re-run: drops existing policies before recreating

-- ─── Products ────────────────────────────────────────────────────────────────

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

CREATE INDEX IF NOT EXISTS products_category_idx ON public.products (category);
CREATE INDEX IF NOT EXISTS products_brand_idx    ON public.products (brand_id);
CREATE INDEX IF NOT EXISTS products_scraped_idx  ON public.products (scraped_at DESC);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "products_public_read"  ON public.products;
DROP POLICY IF EXISTS "products_service_write" ON public.products;

CREATE POLICY "products_public_read"
  ON public.products FOR SELECT
  USING (true);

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

DROP POLICY IF EXISTS "analytics_service_all" ON public.analytics_events;

CREATE POLICY "analytics_service_all"
  ON public.analytics_events FOR ALL
  USING (auth.role() = 'service_role');

-- ─── Profiles ────────────────────────────────────────────────────────────────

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

DROP POLICY IF EXISTS "profiles_self_rw"      ON public.profiles;
DROP POLICY IF EXISTS "profiles_service_all"  ON public.profiles;

CREATE POLICY "profiles_self_rw"
  ON public.profiles FOR ALL
  USING (auth.uid() = id);

CREATE POLICY "profiles_service_all"
  ON public.profiles FOR ALL
  USING (auth.role() = 'service_role');

-- ─── Subscriptions ───────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.subscriptions (
  id              bigserial    PRIMARY KEY,
  user_id         uuid         NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id         text         NOT NULL,
  status          text         NOT NULL DEFAULT 'active',
  platform        text,
  product_identifier text,
  expires_at      timestamptz,
  created_at      timestamptz  DEFAULT now(),
  updated_at      timestamptz  DEFAULT now()
);

CREATE INDEX IF NOT EXISTS subscriptions_user_idx   ON public.subscriptions (user_id);
CREATE INDEX IF NOT EXISTS subscriptions_status_idx ON public.subscriptions (status);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "subscriptions_self_rw"     ON public.subscriptions;
DROP POLICY IF EXISTS "subscriptions_service_all" ON public.subscriptions;

CREATE POLICY "subscriptions_self_rw"
  ON public.subscriptions FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "subscriptions_service_all"
  ON public.subscriptions FOR ALL
  USING (auth.role() = 'service_role');

-- ─── Credits ─────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.credits (
  id         bigserial    PRIMARY KEY,
  user_id    uuid         NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount     integer      NOT NULL,
  source     text         NOT NULL DEFAULT 'iap',
  created_at timestamptz  DEFAULT now()
);

CREATE INDEX IF NOT EXISTS credits_user_idx ON public.credits (user_id);

ALTER TABLE public.credits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "credits_self_rw"     ON public.credits;
DROP POLICY IF EXISTS "credits_service_all" ON public.credits;

CREATE POLICY "credits_self_rw"
  ON public.credits FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "credits_service_all"
  ON public.credits FOR ALL
  USING (auth.role() = 'service_role');

-- ─── Auto-create profile on signup ───────────────────────────────────────────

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
