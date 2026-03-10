// animations/timings.ts — Easing configs for Reanimated
import { Easing } from 'react-native-reanimated';

export const timings = {
  fast: { duration: 200, easing: Easing.bezier(0.25, 0.1, 0.25, 1) },
  normal: { duration: 350, easing: Easing.bezier(0.25, 0.1, 0.25, 1) },
  slow: { duration: 500, easing: Easing.bezier(0.16, 1, 0.3, 1) },
  shimmer: { duration: 800, easing: Easing.linear },
} as const;
