// constants/demo-data.ts - Demo data with real images

import { outfitImages } from './images';

export const demoTranslations = [
  {
    id: '1',
    title: 'Cozy Autumn Vibes',
    direction: 'westernToDesi' as const,
    vibes: ['Warm', 'Layered', 'Casual'],
    sourceImage: outfitImages.western[0],
    translatedItems: [
      {
        id: 'p1',
        name: 'Embroidered Lawn Kurta',
        type: 'Top',
        color: '#8B7355',
        brand: 'Khaadi',
        price: 4950,
        occasion: 'Casual',
        image: outfitImages.desi[0],
      },
      {
        id: 'p2',
        name: 'Straight Shalwar',
        type: 'Bottom',
        color: '#D8D2C2',
        brand: 'Limelight',
        price: 2800,
        occasion: 'Daily Wear',
        image: outfitImages.desi[1],
      },
    ],
    culturalContext: 'The layered Western autumn aesthetic translates beautifully into a warm kurta-palazzo combination. Earth tones and cozy fabrics mirror traditional handloom cotton with subtle embroidery.',
  },
  {
    id: '2',
    title: 'Office Elegance',
    direction: 'desiToWestern' as const,
    vibes: ['Professional', 'Elegant', 'Modern'],
    sourceImage: outfitImages.desi[2],
    translatedItems: [
      {
        id: 'p3',
        name: 'Formal Kurta',
        type: 'Outerwear',
        color: '#4A4947',
        brand: 'Gul Ahmed',
        price: 6500,
        occasion: 'Work',
        image: outfitImages.western[1],
      },
      {
        id: 'p4',
        name: 'Straight Trousers',
        type: 'Bottom',
        color: '#4A4947',
        brand: 'Outfitters',
        price: 3800,
        occasion: 'Office',
        image: outfitImages.western[2],
      },
    ],
    culturalContext: 'The structured elegance of a traditional saree drape is reimagined as a tailored Western power suit. The fluidity is echoed in the wide-leg silhouette.',
  },
  {
    id: '3',
    title: 'Festive Fusion',
    direction: 'fusion' as const,
    vibes: ['Glamorous', 'Festive', 'Bold'],
    sourceImage: outfitImages.fusion[0],
    translatedItems: [
      {
        id: 'p5',
        name: 'Embroidered Chiffon Kurta',
        type: 'Top',
        color: '#B17457',
        brand: 'Sana Safinaz',
        price: 18500,
        occasion: 'Festive',
        image: outfitImages.desi[3],
      },
      {
        id: 'p6',
        name: 'Embroidered Sharara',
        type: 'Bottom',
        color: '#B17457',
        brand: 'Sana Safinaz',
        price: 14500,
        occasion: 'Wedding',
        image: outfitImages.desi[4],
      },
    ],
    culturalContext: 'Fusion at its finest - pairing a contemporary Western crop top with intricate South Asian embellishments creates a stunning modern festive look.',
  },
  {
    id: '4',
    title: 'Street Style',
    direction: 'westernToDesi' as const,
    vibes: ['Casual', 'Trendy', 'Young'],
    sourceImage: outfitImages.western[2],
    translatedItems: [
      {
        id: 'p7',
        name: 'Printed Pret Kurta',
        type: 'Top',
        color: '#6B9080',
        brand: 'Bonanza Satrangi',
        price: 3200,
        occasion: 'Casual',
        image: outfitImages.desi[1],
      },
    ],
    culturalContext: 'Urban street style gets a desi makeover with contemporary prints and relaxed silhouettes.',
  },
];

export const trendingLooks = [
  {
    id: 't1',
    title: 'Minimal Saree Drape',
    direction: 'desiToWestern' as const,
    image: outfitImages.desi[0],
    likes: 1243,
  },
  {
    id: 't2',
    title: 'Boho to Bohemia',
    direction: 'westernToDesi' as const,
    image: outfitImages.western[4],
    likes: 892,
  },
  {
    id: 't3',
    title: 'Contemporary Lehenga',
    direction: 'fusion' as const,
    image: outfitImages.fusion[1],
    likes: 756,
  },
  {
    id: 't4',
    title: 'Power Suit Saree',
    direction: 'desiToWestern' as const,
    image: outfitImages.desi[2],
    likes: 634,
  },
];

export const filterCategories = [
  'All',
  'Wedding',
  'Casual',
  'Office',
  'Festive',
  'Street',
  'Evening',
];

export const wardrobeCategories = [
  'All',
  'Tops',
  'Bottoms',
  'Dresses',
  'Ethnic',
  'Accessories',
];

export const wardrobeItems = [
  { id: 'w1', name: 'Navy Kurta', category: 'Ethnic', color: '#2E4057', image: outfitImages.desi[1] },
  { id: 'w2', name: 'White Pants', category: 'Bottoms', color: '#F5F1E8', image: outfitImages.western[3] },
  { id: 'w3', name: 'Beige Dupatta', category: 'Accessories', color: '#D8D2C2', image: outfitImages.desi[4] },
  { id: 'w4', name: 'Blazer', category: 'Tops', color: '#4A4947', image: outfitImages.western[1] },
  { id: 'w5', name: 'Silk Saree', category: 'Ethnic', color: '#B17457', image: outfitImages.desi[0] },
  { id: 'w6', name: 'Linen Dress', category: 'Dresses', color: '#E5DFD0', image: outfitImages.western[4] },
];

export const stylePreferences = [
  'Wedding season prep',
  'Festive styling',
  'Everyday fusion',
  'Exploring South Asian fashion',
  'Recreating social media looks',
];

export const sizes = ['XS', 'S', 'M', 'L', 'XL'];
