// animations/springs.ts — Reusable spring configs for Reanimated

export const springs = {
  // Snappy — buttons, chips, micro-interactions
  snappy: { damping: 15, stiffness: 200, mass: 0.8 },

  // Smooth — cards, panels, page transitions
  smooth: { damping: 20, stiffness: 120, mass: 1 },

  // Bouncy — success states, celebrations
  bouncy: { damping: 10, stiffness: 150, mass: 0.6 },

  // Gentle — fades, blurs, background shifts
  gentle: { damping: 25, stiffness: 80, mass: 1.2 },

  // Stiff — tab switches, immediate feedback
  stiff: { damping: 20, stiffness: 300, mass: 0.7 },
} as const;
