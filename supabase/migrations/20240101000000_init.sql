-- ─────────────────────────────────────────────────────────────────────────────
-- StyleBridge — Complete Supabase Auth migration
-- Run in Supabase SQL Editor if CLI push fails
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Profiles (linked to auth.users) ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
    id                UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email             TEXT,
    name              TEXT NOT NULL DEFAULT '',
    style_preferences JSONB DEFAULT '[]'::jsonb,
    size              TEXT,
    color_profile     JSONB,
    style_profile     JSONB,
    referral_code     TEXT UNIQUE,
    referred_by       TEXT,
    created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_referral ON profiles(referral_code);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, name)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1))
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ── Drop old TEXT-based subscriptions table ─────────────────────────────────
DROP TABLE IF EXISTS subscriptions CASCADE;

-- ── Subscriptions (UUID-based) ──────────────────────────────────────────────
CREATE TABLE subscriptions (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id            UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    plan_id            TEXT NOT NULL,
    status             TEXT NOT NULL DEFAULT 'active',
    platform           TEXT DEFAULT 'ios',
    product_identifier TEXT,
    expires_at         TIMESTAMPTZ,
    created_at         TIMESTAMPTZ DEFAULT NOW(),
    updated_at         TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subs_user ON subscriptions(user_id);

-- ── Credits ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS credits (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    amount     INTEGER NOT NULL,
    source     TEXT NOT NULL DEFAULT 'iap',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_credits_user ON credits(user_id);

-- Credits balance view
CREATE OR REPLACE VIEW credits_balance AS
SELECT user_id, COALESCE(SUM(amount), 0) AS balance
FROM credits
GROUP BY user_id;

-- ── Row Level Security ──────────────────────────────────────────────────────
ALTER TABLE profiles      ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE credits       ENABLE ROW LEVEL SECURITY;

-- Profiles
DO $$ BEGIN CREATE POLICY profiles_select_own ON profiles FOR SELECT USING (auth.uid() = id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY profiles_update_own ON profiles FOR UPDATE USING (auth.uid() = id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY profiles_insert_own ON profiles FOR INSERT WITH CHECK (auth.uid() = id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Subscriptions
DO $$ BEGIN CREATE POLICY subs_select_own ON subscriptions FOR SELECT USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY subs_insert_own ON subscriptions FOR INSERT WITH CHECK (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY subs_update_own ON subscriptions FOR UPDATE USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Credits
DO $$ BEGIN CREATE POLICY credits_select_own ON credits FOR SELECT USING (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY credits_insert_own ON credits FOR INSERT WITH CHECK (auth.uid() = user_id); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
