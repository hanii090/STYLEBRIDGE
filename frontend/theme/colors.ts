// theme/colors.ts - Premium Pakistani Fashion Palette
// Main app: clean white/minimal. Accent: warm copper/gold (visible on both light & dark bg)

export const colors = {
  // ── Primary Backgrounds ──
  bg: {
    primary: '#FFFFFF',        // Pure white — main background
    secondary: '#F9F7F5',      // Warm off-white
    tertiary: '#F3EFE9',       // Warm card tint
    dark: '#0D0B09',           // Near-black for dark sections
  },

  // ── Accent Colors (warm copper — works on dark AND light bg) ──
  accent: {
    primary: '#B7895A',        // Warm copper — primary CTA & text
    secondary: '#8B6542',      // Deep copper
    muted: '#F8F1E8',          // Very light warm tint for chips/states
    gradient1: '#C8A06B',      // Gold gradient start
    gradient2: '#A07040',      // Copper gradient end
  },

  // ── Glass / Frosted surface tokens ──
  glass: {
    bg: 'rgba(255, 255, 255, 0.88)',
    border: 'rgba(183, 137, 90, 0.15)',
    borderActive: 'rgba(183, 137, 90, 0.8)',
    shimmer: 'rgba(255, 255, 255, 0.6)',
    dark: 'rgba(13, 11, 9, 0.88)',
  },

  // ── Metallic accents ──
  metallic: {
    gold: '#C9A96E',           // Rich gold — Pro badge
    silver: '#B0ADAA',
    rose: '#C97B7B',
  },

  // ── Neutral Tones ──
  neutral: {
    sand: '#E8E2D9',           // Warm border
    warm: '#F3EFE9',
    cool: '#D4D0CA',
  },

  // ── Text Colors ──
  text: {
    primary: '#1A1108',        // Near-black warm — main text
    secondary: '#5C4A35',      // Warm brown — secondary
    tertiary: '#9C8A76',       // Warm gray — hints/captions
    inverse: '#FFFFFF',        // For dark backgrounds
    accent: '#B7895A',         // Copper text
  },

  // ── Card & Surface ──
  card: {
    bg: '#FFFFFF',
    border: '#EDE7DD',
    shadow: 'rgba(183, 137, 90, 0.08)',
  },

  // ── Semantic Colors ──
  semantic: {
    success: '#4A9B6F',
    warning: '#C9A96E',
    error: '#D32F2F',
    info: '#4A7CB5',
  },

  // ── Direction Tags ──
  direction: {
    westernToDesi: { bg: '#F8F1E8', text: '#8B6542', border: '#E8D9C4' },
    desiToWestern: { bg: '#F0F4F8', text: '#4A7CB5', border: '#C8D8E8' },
    fusion: { bg: '#F0F8F4', text: '#3D7A5C', border: '#C0DDD0' },
  },

  // ── Overlays ──
  overlay: {
    light: 'rgba(255, 255, 255, 0.95)',
    dark: 'rgba(13, 11, 9, 0.80)',
    gradient: ['transparent', 'rgba(13, 11, 9, 0.85)'] as const,
  },
} as const;
