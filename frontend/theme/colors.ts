// theme/colors.ts - Warm Earthy Color Palette

export const colors = {
  // ── Primary Backgrounds ──
  bg: {
    primary: '#FAF7F0',        // Cream - main background
    secondary: '#F5F1E8',      // Slightly darker cream
    tertiary: '#EBE6DB',       // Card backgrounds
    dark: '#4A4947',           // Dark sections
  },

  // ── Accent Colors ──
  accent: {
    primary: '#B17457',        // Terracotta - primary CTA
    secondary: '#C48B6F',      // Lighter terracotta
    muted: 'rgba(177, 116, 87, 0.12)', // Background tint
  },

  // ── Neutral Tones ──
  neutral: {
    sand: '#D8D2C2',           // Sandy beige - borders, dividers
    warm: '#E5DFD0',           // Warm gray
    cool: '#C9C3B5',           // Cool beige
  },

  // ── Text Colors ──
  text: {
    primary: '#4A4947',        // Dark charcoal - main text
    secondary: '#7A7875',      // Medium gray - secondary text
    tertiary: '#A9A5A0',       // Light gray - hints
    inverse: '#FAF7F0',        // For dark backgrounds
    accent: '#B17457',         // Terracotta text
  },

  // ── Card & Surface ──
  card: {
    bg: '#FFFFFF',
    border: '#E5E0D5',
    shadow: 'rgba(74, 73, 71, 0.08)',
  },

  // ── Semantic Colors ──
  semantic: {
    success: '#6B9080',        // Sage green
    warning: '#D4A574',        // Warm amber
    error: '#C17B7B',          // Muted red
    info: '#8BA4B4',           // Soft blue
  },

  // ── Direction Tags ──
  direction: {
    westernToDesi: { bg: '#F5EDE8', text: '#B17457', border: '#D8C4B8' },
    desiToWestern: { bg: '#E8F0ED', text: '#6B9080', border: '#B8D4C8' },
    fusion: { bg: '#F0EDE5', text: '#8B7355', border: '#D4C8B8' },
  },

  // ── Overlays ──
  overlay: {
    light: 'rgba(250, 247, 240, 0.9)',
    dark: 'rgba(74, 73, 71, 0.7)',
    gradient: ['transparent', 'rgba(74, 73, 71, 0.6)'],
  },
} as const;
