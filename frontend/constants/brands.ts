// constants/brands.ts - Pakistani fashion brand catalogue
// Tier 1: Shopify-based stores with scrapeable product feeds
// Scrape endpoint: https://{storeDomain}/products.json?limit=250&page=1

export type BrandTier = 1 | 2 | 3;

export interface Brand {
  id: string;
  name: string;
  tier: BrandTier;
  storeDomain: string;
  platform: 'shopify' | 'custom';
  affiliateAvailable: boolean;
  affiliatePlatform?: string;
  commissionRange?: string;
  priceRangeGBP: { min: number; max: number };
  priceRangePKR: { min: number; max: number };
  styles: string[];
  occasions: string[];
  notes: string;
  logoColor: string;
  accentColor: string;
  shopBaseUrl: string;
}

export const BRANDS: Brand[] = [
  // ─── TIER 1 — Launch brands ───────────────────────────────────────────────
  {
    id: 'khaadi',
    name: 'Khaadi',
    tier: 1,
    storeDomain: 'khaadi.com',
    platform: 'shopify',
    affiliateAvailable: true,
    affiliatePlatform: 'Otto / BixGrow',
    commissionRange: '5–18%',
    priceRangeGBP: { min: 15, max: 80 },
    priceRangePKR: { min: 2500, max: 15000 },
    styles: ['casual', 'festive', 'formal', 'daily'],
    occasions: ['casual', 'work', 'festive', 'wedding'],
    notes: '62+ stores. UK stores exist. Biggest name in Pakistani fashion.',
    logoColor: '#1A1A1A',
    accentColor: '#C9A96E',
    shopBaseUrl: 'https://khaadi.com',
  },
  {
    id: 'sapphire',
    name: 'Sapphire',
    tier: 1,
    storeDomain: 'pk.sapphireonline.pk',
    platform: 'shopify',
    affiliateAvailable: false,
    priceRangeGBP: { min: 12, max: 60 },
    priceRangePKR: { min: 2000, max: 10000 },
    styles: ['modern', 'casual', 'festive', 'fusion'],
    occasions: ['casual', 'work', 'festive', 'date_night'],
    notes: 'Modern aesthetic, strong with Gen Z. Shopify store with product JSON feed.',
    logoColor: '#2B4A8A',
    accentColor: '#4A7BC4',
    shopBaseUrl: 'https://pk.sapphireonline.pk',
  },
  {
    id: 'gul_ahmed',
    name: 'Gul Ahmed / IDEAS',
    tier: 1,
    storeDomain: 'gulahmed.com',
    platform: 'custom',
    affiliateAvailable: false,
    priceRangeGBP: { min: 10, max: 70 },
    priceRangePKR: { min: 1500, max: 12000 },
    styles: ['classic', 'traditional', 'festive', 'lawn'],
    occasions: ['casual', 'festive', 'wedding'],
    notes: 'Oldest textile house. Massive range. Vertical integration.',
    logoColor: '#8B1A1A',
    accentColor: '#C94040',
    shopBaseUrl: 'https://gulahmed.com',
  },
  {
    id: 'sana_safinaz',
    name: 'Sana Safinaz',
    tier: 1,
    storeDomain: 'sanasafinaz.com',
    platform: 'shopify',
    affiliateAvailable: false,
    priceRangeGBP: { min: 30, max: 200 },
    priceRangePKR: { min: 5000, max: 35000 },
    styles: ['premium', 'festive', 'formal', 'modern'],
    occasions: ['wedding', 'festive', 'work', 'date_night'],
    notes: 'Premium / festive. Higher price = higher commission potential.',
    logoColor: '#2C3E50',
    accentColor: '#8E6B3E',
    shopBaseUrl: 'https://sanasafinaz.com',
  },
  {
    id: 'maria_b',
    name: 'Maria.B',
    tier: 1,
    storeDomain: 'mariab.pk',
    platform: 'shopify',
    affiliateAvailable: false,
    priceRangeGBP: { min: 25, max: 500 },
    priceRangePKR: { min: 4000, max: 80000 },
    styles: ['luxury', 'bridal', 'festive', 'couture'],
    occasions: ['wedding', 'festive', 'date_night'],
    notes: 'Luxury + bridal. Aspirational. Highest price point.',
    logoColor: '#1C1C1C',
    accentColor: '#B8860B',
    shopBaseUrl: 'https://mariab.pk',
  },

  // ─── TIER 2 — Month 2 expansion ───────────────────────────────────────────
  {
    id: 'limelight',
    name: 'Limelight',
    tier: 2,
    storeDomain: 'limelight.pk',
    platform: 'shopify',
    affiliateAvailable: false,
    priceRangeGBP: { min: 8, max: 35 },
    priceRangePKR: { min: 1200, max: 6000 },
    styles: ['casual', 'trendy', 'youth', 'daily'],
    occasions: ['casual', 'work', 'travel'],
    notes: 'Budget-friendly, younger demographic, great casual/daily wear.',
    logoColor: '#E8A020',
    accentColor: '#F5C040',
    shopBaseUrl: 'https://limelight.pk',
  },
  {
    id: 'beechtree',
    name: 'Beechtree',
    tier: 2,
    storeDomain: 'beechtree.pk',
    platform: 'shopify',
    affiliateAvailable: false,
    priceRangeGBP: { min: 10, max: 45 },
    priceRangePKR: { min: 1500, max: 7500 },
    styles: ['trendy', 'casual', 'basics', 'everyday'],
    occasions: ['casual', 'travel', 'work'],
    notes: 'Trendy affordable basics, fills the everyday gap.',
    logoColor: '#4A7A4A',
    accentColor: '#6BA06B',
    shopBaseUrl: 'https://beechtree.pk',
  },
  {
    id: 'alkaram',
    name: 'Alkaram Studio',
    tier: 2,
    storeDomain: 'alkaramstudio.com',
    platform: 'shopify',
    affiliateAvailable: false,
    priceRangeGBP: { min: 10, max: 50 },
    priceRangePKR: { min: 1500, max: 8500 },
    styles: ['prints', 'family', 'casual', 'festive'],
    occasions: ['casual', 'festive'],
    notes: 'Strong prints, family-oriented, value tier.',
    logoColor: '#8B3A3A',
    accentColor: '#C46060',
    shopBaseUrl: 'https://alkaramstudio.com',
  },
  {
    id: 'junaid_jamshed',
    name: 'J. (Junaid Jamshed)',
    tier: 2,
    storeDomain: 'junaidjamshed.com',
    platform: 'custom',
    affiliateAvailable: false,
    priceRangeGBP: { min: 12, max: 60 },
    priceRangePKR: { min: 2000, max: 10000 },
    styles: ['menswear', 'classic', 'formal', 'festive'],
    occasions: ['casual', 'festive', 'work', 'wedding'],
    notes: 'Only major brand with strong menswear — critical for male users.',
    logoColor: '#1A3A5C',
    accentColor: '#2A5A8C',
    shopBaseUrl: 'https://junaidjamshed.com',
  },
  {
    id: 'bonanza',
    name: 'Bonanza Satrangi',
    tier: 2,
    storeDomain: 'bonanzasatrangi.com',
    platform: 'shopify',
    affiliateAvailable: false,
    priceRangeGBP: { min: 6, max: 30 },
    priceRangePKR: { min: 1000, max: 5000 },
    styles: ['budget', 'casual', 'basics'],
    occasions: ['casual', 'travel'],
    notes: 'Budget + volume, good for alternatives suggestions.',
    logoColor: '#FF6B35',
    accentColor: '#FF8C5A',
    shopBaseUrl: 'https://bonanzasatrangi.com',
  },
  {
    id: 'nishat',
    name: 'Nishat Linen',
    tier: 2,
    storeDomain: 'nishatlinen.com',
    platform: 'custom',
    affiliateAvailable: false,
    priceRangeGBP: { min: 15, max: 65 },
    priceRangePKR: { min: 2500, max: 11000 },
    styles: ['quality', 'classic', 'linen', 'mid-range'],
    occasions: ['casual', 'work', 'festive'],
    notes: 'Quality fabrics, mid-range, strong brand recognition.',
    logoColor: '#2E5E4E',
    accentColor: '#4A8C7A',
    shopBaseUrl: 'https://nishatlinen.com',
  },

  // ─── UK Resellers — immediate affiliate revenue ────────────────────────────
  {
    id: 'janan',
    name: 'Janan',
    tier: 1,
    storeDomain: 'janan.com',
    platform: 'shopify',
    affiliateAvailable: true,
    affiliatePlatform: 'Direct outreach',
    priceRangeGBP: { min: 20, max: 150 },
    priceRangePKR: { min: 0, max: 0 },
    styles: ['casual', 'festive', 'fusion', 'daily'],
    occasions: ['casual', 'festive', 'wedding'],
    notes: 'UK-based Pakistani fashion reseller. Stocks Sapphire, Sana Safinaz, Gul Ahmed, Maria.B. Ships UK/EU.',
    logoColor: '#C9A96E',
    accentColor: '#B17457',
    shopBaseUrl: 'https://janan.com',
  },
  {
    id: 'burooj',
    name: 'Burooj',
    tier: 1,
    storeDomain: 'burooj.co.uk',
    platform: 'shopify',
    affiliateAvailable: true,
    affiliatePlatform: 'Direct outreach',
    priceRangeGBP: { min: 25, max: 200 },
    priceRangePKR: { min: 0, max: 0 },
    styles: ['festive', 'wedding', 'premium'],
    occasions: ['wedding', 'festive', 'date_night'],
    notes: 'UK Pakistani fashion boutique. Stocks premium brands with UK pricing and shipping.',
    logoColor: '#2C3E50',
    accentColor: '#8E44AD',
    shopBaseUrl: 'https://burooj.co.uk',
  },

  // ─── TIER 3 — Premium / Designer (month 3+) ───────────────────────────────
  {
    id: 'elan',
    name: 'Élan',
    tier: 3,
    storeDomain: 'elanofficial.com',
    platform: 'shopify',
    affiliateAvailable: false,
    priceRangeGBP: { min: 80, max: 600 },
    priceRangePKR: { min: 14000, max: 100000 },
    styles: ['luxury', 'occasion', 'festive', 'editorial'],
    occasions: ['wedding', 'festive', 'date_night'],
    notes: 'Luxury occasion wear, aspirational.',
    logoColor: '#1A0A0A',
    accentColor: '#8B1A1A',
    shopBaseUrl: 'https://elanofficial.com',
  },
  {
    id: 'asim_jofa',
    name: 'Asim Jofa',
    tier: 3,
    storeDomain: 'asimjofa.com',
    platform: 'custom',
    affiliateAvailable: false,
    priceRangeGBP: { min: 60, max: 400 },
    priceRangePKR: { min: 10000, max: 70000 },
    styles: ['embroidered', 'premium', 'festive', 'occasion'],
    occasions: ['wedding', 'festive'],
    notes: 'Premium embroidered collections.',
    logoColor: '#4A1A4A',
    accentColor: '#8A3A8A',
    shopBaseUrl: 'https://asimjofa.com',
  },
  {
    id: 'faraz_manan',
    name: 'Faraz Manan',
    tier: 3,
    storeDomain: 'farazmanan.com',
    platform: 'custom',
    affiliateAvailable: false,
    priceRangeGBP: { min: 120, max: 800 },
    priceRangePKR: { min: 20000, max: 140000 },
    styles: ['bridal', 'formal', 'couture'],
    occasions: ['wedding'],
    notes: 'High-end bridal/formal.',
    logoColor: '#0A0A0A',
    accentColor: '#C9A96E',
    shopBaseUrl: 'https://farazmanan.com',
  },
  {
    id: 'zara_shahjahan',
    name: 'Zara Shahjahan',
    tier: 3,
    storeDomain: 'zarashahjahan.com',
    platform: 'shopify',
    affiliateAvailable: false,
    priceRangeGBP: { min: 50, max: 350 },
    priceRangePKR: { min: 9000, max: 60000 },
    styles: ['designer', 'editorial', 'festive', 'premium'],
    occasions: ['wedding', 'festive', 'date_night'],
    notes: 'Designer aesthetic, editorial appeal.',
    logoColor: '#2A1A0A',
    accentColor: '#8B6B3A',
    shopBaseUrl: 'https://zarashahjahan.com',
  },
];

export const TIER_1_BRANDS = BRANDS.filter((b) => b.tier === 1);
export const TIER_2_BRANDS = BRANDS.filter((b) => b.tier === 2);
export const TIER_3_BRANDS = BRANDS.filter((b) => b.tier === 3);

export const getBrandById = (id: string): Brand | undefined =>
  BRANDS.find((b) => b.id === id);

export const getBrandsByOccasion = (occasion: string): Brand[] =>
  BRANDS.filter((b) => b.occasions.includes(occasion));

export const getBrandsByTier = (tier: BrandTier): Brand[] =>
  BRANDS.filter((b) => b.tier === tier);

// Shopify product feed URL builder
export const getShopifyProductFeedUrl = (storeDomain: string, page = 1): string =>
  `https://${storeDomain}/products.json?limit=250&page=${page}`;
