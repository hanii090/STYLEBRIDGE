// theme/typography.ts - Metallic Frost Typography System
import { TextStyle, Platform } from 'react-native';

// Font stack - using system fonts for MVP, upgrade to custom fonts later
const getFontFamily = (weight: 'regular' | 'medium' | 'semibold' | 'bold') => {
  if (Platform.OS === 'ios') {
    switch (weight) {
      case 'bold': return 'System';
      case 'semibold': return 'System';
      case 'medium': return 'System';
      default: return 'System';
    }
  }
  // Android - use system fonts
  return 'System';
};

export const typography = {
  // Display — Large headlines
  displayLarge: {
    fontFamily: getFontFamily('bold'),
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.5,
    fontWeight: '700' as TextStyle['fontWeight'],
  },
  displayMedium: {
    fontFamily: getFontFamily('bold'),
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.3,
    fontWeight: '700' as TextStyle['fontWeight'],
  },
  displaySmall: {
    fontFamily: getFontFamily('semibold'),
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: 0,
    fontWeight: '600' as TextStyle['fontWeight'],
  },

  // Headlines
  headlineLarge: {
    fontFamily: getFontFamily('bold'),
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: 0.2,
    fontWeight: '700' as TextStyle['fontWeight'],
  },
  headlineMedium: {
    fontFamily: getFontFamily('semibold'),
    fontSize: 17,
    lineHeight: 22,
    letterSpacing: 0.2,
    fontWeight: '600' as TextStyle['fontWeight'],
  },
  headlineSmall: {
    fontFamily: getFontFamily('medium'),
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: 0.3,
    fontWeight: '500' as TextStyle['fontWeight'],
  },

  // Body
  bodyLarge: {
    fontFamily: getFontFamily('regular'),
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0.15,
    fontWeight: '400' as TextStyle['fontWeight'],
  },
  bodyMedium: {
    fontFamily: getFontFamily('regular'),
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.15,
    fontWeight: '400' as TextStyle['fontWeight'],
  },
  bodySmall: {
    fontFamily: getFontFamily('regular'),
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
    fontWeight: '400' as TextStyle['fontWeight'],
  },

  // Labels
  labelLarge: {
    fontFamily: getFontFamily('semibold'),
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.5,
    fontWeight: '600' as TextStyle['fontWeight'],
  },
  labelMedium: {
    fontFamily: getFontFamily('medium'),
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.8,
    fontWeight: '500' as TextStyle['fontWeight'],
    textTransform: 'uppercase' as TextStyle['textTransform'],
  },
  labelSmall: {
    fontFamily: getFontFamily('medium'),
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 1.0,
    fontWeight: '500' as TextStyle['fontWeight'],
    textTransform: 'uppercase' as TextStyle['textTransform'],
  },

  // Mono
  mono: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.5,
    fontWeight: '400' as TextStyle['fontWeight'],
  },
} as const;
