// theme/colors.ts - Metallic Frost Design System

export const colors = {
  // ── Backgrounds ──
  bg: {
    primary: '#0A0A0F',        // Near-black with blue undertone
    secondary: '#12121A',      // Slightly lighter dark
    tertiary: '#1A1A28',       // Card backgrounds
    gradient1: '#0D0D1A',      // Gradient start
    gradient2: '#1A0A2E',      // Gradient end (deep purple)
  },

  // ── Glass ──
  glass: {
    bg: 'rgba(255, 255, 255, 0.06)',      // Glass panel fill
    bgHover: 'rgba(255, 255, 255, 0.10)', // Glass panel hover
    border: 'rgba(255, 255, 255, 0.12)',   // Subtle glass border
    borderActive: 'rgba(255, 255, 255, 0.20)', // Active glass border
    shimmer: 'rgba(255, 255, 255, 0.04)', // Inner shimmer highlight
  },

  // ── Accent — Rose Gold (primary action) ──
  accent: {
    primary: '#E94560',        // Rose-red — CTAs, active states
    secondary: '#FF6B81',      // Lighter rose — hover states
    muted: 'rgba(233, 69, 96, 0.15)', // Background tint
    gradient1: '#E94560',      // Gradient start
    gradient2: '#C73550',      // Gradient end
  },

  // ── Metallic — Gold (premium feel) ──
  metallic: {
    gold: '#D4A843',           // Warm gold — icons, highlights
    silver: '#C0C0D0',         // Cool silver — secondary icons
    bronze: '#B87333',         // Bronze — tertiary accents
  },

  // ── Semantic ──
  semantic: {
    success: '#0D9488',        // Teal — matches, confirmations
    warning: '#D97706',        // Amber — missing items, suggestions
    error: '#DC2626',          // Red — errors
    info: '#3B82F6',           // Blue — tips, info
  },

  // ── Text ──
  text: {
    primary: '#F5F5F7',        // Near-white
    secondary: '#A0A0B0',     // Muted
    tertiary: '#6B6B80',      // Subtle
    inverse: '#0A0A0F',       // For light backgrounds
    accent: '#E94560',         // Accent text
    gold: '#D4A843',           // Metallic text
  },

  // ── Direction Tags ──
  direction: {
    westernToDesi: { bg: 'rgba(233, 69, 96, 0.15)', text: '#FF6B81' },
    desiToWestern: { bg: 'rgba(13, 148, 136, 0.15)', text: '#2DD4BF' },
    fusion: { bg: 'rgba(212, 168, 67, 0.15)', text: '#D4A843' },
  },
} as const;
