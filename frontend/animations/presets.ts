// animations/presets.ts — 60fps animation configs for react-native-reanimated
import { Easing } from 'react-native-reanimated';

// ─── Spring configs ───────────────────────────────────────────────────────────

export const springs = {
  snappy: {
    damping: 18,
    stiffness: 250,
    mass: 0.8,
    overshootClamping: false,
    restDisplacementThreshold: 0.01,
    restSpeedThreshold: 0.01,
  },
  smooth: {
    damping: 22,
    stiffness: 180,
    mass: 1,
    overshootClamping: false,
    restDisplacementThreshold: 0.01,
    restSpeedThreshold: 0.01,
  },
  bouncy: {
    damping: 12,
    stiffness: 200,
    mass: 0.9,
    overshootClamping: false,
    restDisplacementThreshold: 0.01,
    restSpeedThreshold: 0.01,
  },
  gentle: {
    damping: 28,
    stiffness: 120,
    mass: 1.2,
    overshootClamping: false,
    restDisplacementThreshold: 0.01,
    restSpeedThreshold: 0.01,
  },
  stiff: {
    damping: 20,
    stiffness: 350,
    mass: 0.7,
    overshootClamping: true,
    restDisplacementThreshold: 0.001,
    restSpeedThreshold: 0.001,
  },
} as const;

// ─── Timing configs ───────────────────────────────────────────────────────────

export const timings = {
  fast: { duration: 180, easing: Easing.out(Easing.cubic) },
  medium: { duration: 280, easing: Easing.inOut(Easing.cubic) },
  slow: { duration: 420, easing: Easing.inOut(Easing.cubic) },
  linear: { duration: 300, easing: Easing.linear },
  easeIn: { duration: 220, easing: Easing.in(Easing.cubic) },
  easeOut: { duration: 220, easing: Easing.out(Easing.cubic) },
} as const;

// ─── Stagger helpers ──────────────────────────────────────────────────────────

export function staggerDelay(index: number, base = 55): number {
  return index * base;
}

export function cardEnterDelay(index: number): number {
  return 100 + index * 65;
}

// ─── Press scale values ───────────────────────────────────────────────────────

export const pressScales = {
  card: 0.97,
  button: 0.95,
  fab: 0.88,
  icon: 0.90,
} as const;
