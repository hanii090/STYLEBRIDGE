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
