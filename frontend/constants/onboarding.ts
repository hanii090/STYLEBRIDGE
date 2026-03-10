// constants/onboarding.ts - Onboarding slide data with images

import { outfitImages } from './images';

export const onboardingSlides = [
  {
    id: 1,
    title: 'Discover Cross-Cultural Style',
    subtitle: 'Screenshot any outfit from Instagram, TikTok, or Pinterest',
    image: outfitImages.western[0],
    accent: '#B17457',
  },
  {
    id: 2,
    title: 'AI-Powered Translation',
    subtitle: 'Western to South Asian, South Asian to Western, or fusion',
    image: outfitImages.desi[0],
    accent: '#6B9080',
  },
  {
    id: 3,
    title: 'Shop & Try On',
    subtitle: 'Find shoppable matches and see how they look on you',
    image: outfitImages.fusion[0],
    accent: '#8B7355',
  },
];
