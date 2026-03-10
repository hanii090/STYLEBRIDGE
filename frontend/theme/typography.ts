// theme/typography.ts - Clean Typography System
import { TextStyle, Platform } from 'react-native';

export const typography = {
  // Display - Large titles
  displayLarge: {
    fontSize: 32,
    lineHeight: 40,
    letterSpacing: -0.5,
    fontWeight: '600' as TextStyle['fontWeight'],
  },
  displayMedium: {
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.3,
    fontWeight: '600' as TextStyle['fontWeight'],
  },
  displaySmall: {
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: 0,
    fontWeight: '600' as TextStyle['fontWeight'],
  },

  // Headlines
  headlineLarge: {
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: 0.1,
    fontWeight: '600' as TextStyle['fontWeight'],
  },
  headlineMedium: {
    fontSize: 17,
    lineHeight: 22,
    letterSpacing: 0.1,
    fontWeight: '500' as TextStyle['fontWeight'],
  },
  headlineSmall: {
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: 0.2,
    fontWeight: '500' as TextStyle['fontWeight'],
  },

  // Body
  bodyLarge: {
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0.15,
    fontWeight: '400' as TextStyle['fontWeight'],
  },
  bodyMedium: {
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.15,
    fontWeight: '400' as TextStyle['fontWeight'],
  },
  bodySmall: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
    fontWeight: '400' as TextStyle['fontWeight'],
  },

  // Labels
  labelLarge: {
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.3,
    fontWeight: '500' as TextStyle['fontWeight'],
  },
  labelMedium: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.5,
    fontWeight: '500' as TextStyle['fontWeight'],
    textTransform: 'uppercase' as TextStyle['textTransform'],
  },
  labelSmall: {
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.8,
    fontWeight: '500' as TextStyle['fontWeight'],
    textTransform: 'uppercase' as TextStyle['textTransform'],
  },

  // Caption
  caption: {
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.3,
    fontWeight: '400' as TextStyle['fontWeight'],
  },
} as const;
