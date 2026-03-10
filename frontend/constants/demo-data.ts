// constants/demo-data.ts - Demo data for UI development

export const demoTranslations = [
  {
    id: '1',
    title: 'Cozy Autumn Look',
    direction: 'westernToDesi' as const,
    vibes: ['Warm', 'Layered', 'Casual'],
    sourceImage: 'https://images.unsplash.com/photo-1551232864-3f0890e580d9?w=400',
    translatedItems: [
      {
        id: 'p1',
        name: 'Embroidered Kurta',
        type: 'Top',
        color: '#8B4513',
        brand: 'FabIndia',
        price: 2499,
        occasion: 'Casual',
      },
      {
        id: 'p2',
        name: 'Churidar Pants',
        type: 'Bottom',
        color: '#2F4F4F',
        brand: 'Biba',
        price: 1299,
        occasion: 'Daily Wear',
      },
    ],
    culturalContext: 'The layered Western autumn aesthetic translates beautifully into a warm kurta-churidar combination. The earth tones and cozy fabrics are mirrored in traditional handloom cotton with subtle embroidery.',
  },
  {
    id: '2',
    title: 'Office Elegance',
    direction: 'desiToWestern' as const,
    vibes: ['Professional', 'Elegant', 'Modern'],
    sourceImage: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=400',
    translatedItems: [
      {
        id: 'p3',
        name: 'Tailored Blazer',
        type: 'Outerwear',
        color: '#191970',
        brand: 'Zara',
        price: 4999,
        occasion: 'Work',
      },
      {
        id: 'p4',
        name: 'Wide-Leg Trousers',
        type: 'Bottom',
        color: '#191970',
        brand: 'Mango',
        price: 3299,
        occasion: 'Office',
      },
    ],
    culturalContext: 'The structured elegance of a traditional saree drape is reimagined as a tailored Western power suit. The fluidity of the pallu is echoed in the wide-leg silhouette.',
  },
  {
    id: '3',
    title: 'Festive Fusion',
    direction: 'fusion' as const,
    vibes: ['Glamorous', 'Festive', 'Bold'],
    sourceImage: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=400',
    translatedItems: [
      {
        id: 'p5',
        name: 'Embellished Crop Top',
        type: 'Top',
        color: '#C41E3A',
        brand: 'Anita Dongre',
        price: 5999,
        occasion: 'Festive',
      },
      {
        id: 'p6',
        name: 'Lehenga Skirt',
        type: 'Bottom',
        color: '#C41E3A',
        brand: 'Anita Dongre',
        price: 8999,
        occasion: 'Wedding',
      },
    ],
    culturalContext: 'Fusion at its finest - pairing a contemporary Western crop top with intricate South Asian embellishments and a traditional lehenga skirt creates a modern festive look.',
  },
];

export const demoProducts = [
  {
    id: 'wp1',
    name: 'Anarkali Kurta Set',
    brand: 'FabIndia',
    price: 3499,
    color: '#9B2335',
    category: 'Ethnic Wear',
    image: 'https://images.unsplash.com/photo-1610030181132-dc10eba95a85?w=400',
  },
  {
    id: 'wp2',
    name: 'Block Print Palazzo',
    brand: 'Biba',
    price: 1899,
    color: '#1E4D2B',
    category: 'Bottoms',
    image: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=400',
  },
  {
    id: 'wp3',
    name: 'Silk Dupatta',
    brand: 'FabIndia',
    price: 2999,
    color: '#D4A843',
    category: 'Accessories',
    image: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=400',
  },
];

export const trendingLooks = [
  {
    id: 't1',
    title: 'Street × Desi',
    direction: 'fusion' as const,
    image: 'https://images.unsplash.com/photo-1558171813-4c088753af8f?w=400',
    likes: 1243,
  },
  {
    id: 't2',
    title: 'Minimal Saree',
    direction: 'desiToWestern' as const,
    image: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=400',
    likes: 892,
  },
  {
    id: 't3',
    title: 'Boho to Bohemia',
    direction: 'westernToDesi' as const,
    image: 'https://images.unsplash.com/photo-1551232864-3f0890e580d9?w=400',
    likes: 756,
  },
];

export const wardrobeItems = [
  { id: 'w1', name: 'Blue Kurta', category: 'Tops', color: '#2563EB' },
  { id: 'w2', name: 'White Churidar', category: 'Bottoms', color: '#F5F5F5' },
  { id: 'w3', name: 'Gold Dupatta', category: 'Accessories', color: '#D4A843' },
  { id: 'w4', name: 'Black Blazer', category: 'Outerwear', color: '#1A1A1A' },
  { id: 'w5', name: 'Maroon Saree', category: 'Ethnic', color: '#800000' },
  { id: 'w6', name: 'Cream Palazzo', category: 'Bottoms', color: '#FFFDD0' },
];

export const filterCategories = [
  'All',
  'Wedding Season',
  'Eid Looks',
  'Casual Fusion',
  'Work Wear',
  'Street × Desi',
  'Evening',
  'Bridal',
];

export const wardrobeCategories = [
  'All',
  'Tops',
  'Bottoms',
  'Outerwear',
  'Ethnic',
  'Accessories',
  'Footwear',
];

export const stylePreferences = [
  'Wedding season prep',
  'Eid / festive styling',
  'Everyday fusion looks',
  'Exploring South Asian fashion',
  'Recreating social media looks',
];

export const sizes = ['XS', 'S', 'M', 'L', 'XL'];

export const brands = [
  { id: 'b1', name: 'FabIndia', logo: '🏪' },
  { id: 'b2', name: 'Biba', logo: '👗' },
  { id: 'b3', name: 'Anita Dongre', logo: '✨' },
  { id: 'b4', name: 'Zara', logo: '🏷️' },
  { id: 'b5', name: 'Mango', logo: '🥭' },
  { id: 'b6', name: 'H&M', logo: '🛍️' },
];
