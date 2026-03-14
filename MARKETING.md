# StyleBridge — Pakistan Marketing & Affiliate Guide

## 1. Supabase Table Setup

Run these SQL statements in your Supabase SQL editor to enable affiliate tracking and referrals:

```sql
-- Affiliate click tracking
CREATE TABLE IF NOT EXISTS affiliate_clicks (
  id          TEXT PRIMARY KEY,
  product_id  TEXT,
  brand_id    TEXT NOT NULL,
  shop_url    TEXT NOT NULL,
  product_name TEXT,
  user_id     TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON affiliate_clicks (brand_id);
CREATE INDEX ON affiliate_clicks (created_at);

-- Referral code columns on users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS referral_code  TEXT UNIQUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS referred_by    TEXT;
CREATE INDEX IF NOT EXISTS idx_users_referral_code ON users (referral_code);
```

---

## 2. Affiliate Programs — Brand by Brand

### Tier A: Immediately actionable (Impact.com)
- **Maria B** — signup at https://app.impact.com (search "Maria B")
- **Sana Safinaz** — signup at https://app.impact.com (search "Sana Safinaz")
- **Alkaram Studio** — signup at https://app.impact.com

### Tier B: Direct outreach (UTM tracking ready — see tracking below)
Contact: `digital@brand.com` or `partnerships@brand.com`

| Brand | Email | Suggested Commission |
|---|---|---|
| Khaadi | digital@khaadi.com | 5-8% CPS |
| Limelight | info@limelight.pk | 5-8% CPS |
| Bonanza Satrangi | digital@bonanzasatrangi.com | 5% CPS |
| Asim Jofa | contact@asimjofa.com | 8-12% CPS |
| Kayseria | info@kayseria.com | 6-10% CPS |

### Tier C: Self-hosted (Shopify Affiliate apps)
These brands likely use Shopify + a referral app — reach out asking if they have an affiliate portal.
- Baroque, Saya, Republic Womenswear, Motifz

---

## 3. Affiliate Outreach Email Template

```
Subject: Affiliate Partnership — StyleBridge (Pakistani Fashion AI App)

Hi [Brand] Digital Team,

I'm the founder of StyleBridge — an AI-powered fashion app that helps the 
Pakistani diaspora (UK, US, Canada, UAE) discover and shop South Asian looks.

We currently feature [Brand] in our style recommendations and are sending 
organic traffic to your store via tracked UTM links. In the last 30 days, 
we've logged [X] outbound clicks to your domain.

We'd love to formalise this as an affiliate partnership:
- Commission: 5-10% on completed sales
- Attribution window: 30 days (last click)
- Tracking: UTM parameters (utm_source=stylebridge)

We can provide monthly click/conversion reports. Would you be open to a 
quick 15-minute call this week?

Best,
[Your name]
StyleBridge | stylebridge.app
```

---

## 4. Marketing Channels

### Social Media (highest priority for Pakistani diaspora)

**TikTok / Instagram** (UK & US Pakistani communities)
- Content idea: "Turn this H&M outfit into a Pakistani look" — demonstrates the core feature
- Content idea: "Eid outfit under Rs. 5,000 — AI styled" 
- Content idea: "5 looks from one Khaadi dupatta"
- Target creators: Pakistani fashion TikTokers in London, Birmingham, NYC, Toronto
- Micro-influencer budget: £50-200 per post (gifting + small fee)

**Recommended influencer categories to DM:**
1. Pakistani diaspora fashion (50k-300k followers)
2. South Asian bridal content creators
3. Modest fashion / hijabi lifestyle creators
4. Pakistani food + lifestyle accounts (cross-promo)

### Communities
- **Reddit**: r/DesiFashion, r/ABCDesis, r/PakistaniAmerican, r/DesiStyle
- **Facebook Groups**: "Pakistani Women in London", "Desi Girls in UK", "Pakistani Fashion & Lifestyle UK/USA"
- **Discord**: South Asian diaspora servers

### App Store Optimization (ASO) — Keywords to target
```
Primary: "Pakistani fashion app", "South Asian style", "AI outfit translator"
Secondary: "shalwar kameez", "Khaadi online", "desi western fashion", "eid outfit ideas"
Long-tail: "how to dress Pakistani style", "western to desi fashion", "kurta recommendations"
```

### SEO Blog Content Ideas
1. "10 Pakistani brands worth shopping online in 2025"
2. "How to dress for a Pakistani wedding (Mehndi, Baraat, Valima guide)"
3. "Lawn vs Khaddar: Pakistan's seasonal fabric guide"
4. "How to convert your Western wardrobe to Pakistani style"
5. "Eid outfit ideas under Rs. 5,000"

---

## 5. UTM Tracking Structure

All shop links are auto-tagged with:
```
?utm_source=stylebridge&utm_medium=app&utm_campaign=shop&utm_content={brand_id}
```

View click data via the admin endpoint:
```
GET /api/affiliate/stats?days=30
Authorization: Bearer {admin_token}
```

---

## 6. Referral Program

Each user gets a unique 6-character code (auto-generated on first `/api/referral/code` call).

**Share copy** (pre-filled in app):
> "Join me on StyleBridge — the AI fashion app for Pakistani & South Asian style! Use my code [CODE] to get started. ✨"

**Incentive ideas** (implement in future):
- 1 free Pro month for every 3 friends who sign up
- Exclusive "Referral Champion" badge on profile
- Early access to new brand collections

---

## 7. Press & PR

**Press angle**: "Pakistani AI startup helping diaspora reconnect with South Asian fashion"

**Target publications**:
- Dawn.com (Pakistan's largest English newspaper — has tech/startup section)
- The News International
- Brown Girl Magazine (South Asian diaspora in US)
- Eastern Eye (South Asian community newspaper UK)
- Desi Blitz (UK South Asian lifestyle)

**Press release hook**:
> StyleBridge uses Google Gemini AI to instantly translate any Western outfit into an equivalent Pakistani look — complete with real product links to Khaadi, Maria B, Sana Safinaz, and 20+ Pakistani brands, all priced in PKR.
