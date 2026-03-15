// theme/typography.ts — Cormorant Garamond (editorial serif) + DM Sans (clean sans)
import { TextStyle } from 'react-native';

export const fonts = {
  serif: {
    regular: 'CormorantGaramond_400Regular',
    medium: 'CormorantGaramond_500Medium',
    semiBold: 'CormorantGaramond_600SemiBold',
    bold: 'CormorantGaramond_700Bold',
    italic: 'CormorantGaramond_400Regular_Italic',
    semiBoldItalic: 'CormorantGaramond_600SemiBold_Italic',
  },
  sans: {
    regular: 'DMSans_400Regular',
    medium: 'DMSans_500Medium',
    semiBold: 'DMSans_600SemiBold',
    bold: 'DMSans_700Bold',
    italic: 'DMSans_400Regular_Italic',
  },
  logo: {
    regular: 'Meghan-Regular',
  },
} as const;

export const typography = {
  // Display — Cormorant Garamond, editorial / fashion-magazine
  displayLarge: {
    fontFamily: fonts.serif.semiBold,
    fontSize: 36,
    lineHeight: 42,
    letterSpacing: -0.5,
    fontWeight: '600' as TextStyle['fontWeight'],
  },
  displayMedium: {
    fontFamily: fonts.serif.semiBold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.3,
    fontWeight: '600' as TextStyle['fontWeight'],
  },
  displaySmall: {
    fontFamily: fonts.serif.semiBold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: 0,
    fontWeight: '600' as TextStyle['fontWeight'],
  },

  // Headlines — Cormorant for large, DM Sans for small
  headlineLarge: {
    fontFamily: fonts.serif.semiBold,
    fontSize: 21,
    lineHeight: 27,
    letterSpacing: 0.1,
    fontWeight: '600' as TextStyle['fontWeight'],
  },
  headlineMedium: {
    fontFamily: fonts.sans.medium,
    fontSize: 17,
    lineHeight: 22,
    letterSpacing: 0.1,
    fontWeight: '500' as TextStyle['fontWeight'],
  },
  headlineSmall: {
    fontFamily: fonts.sans.medium,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: 0.2,
    fontWeight: '500' as TextStyle['fontWeight'],
  },

  // Body — DM Sans, optimised for readability
  bodyLarge: {
    fontFamily: fonts.sans.regular,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0.15,
    fontWeight: '400' as TextStyle['fontWeight'],
  },
  bodyMedium: {
    fontFamily: fonts.sans.regular,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.15,
    fontWeight: '400' as TextStyle['fontWeight'],
  },
  bodySmall: {
    fontFamily: fonts.sans.regular,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
    fontWeight: '400' as TextStyle['fontWeight'],
  },

  // Labels — DM Sans medium
  labelLarge: {
    fontFamily: fonts.sans.medium,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.3,
    fontWeight: '500' as TextStyle['fontWeight'],
  },
  labelMedium: {
    fontFamily: fonts.sans.medium,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.8,
    fontWeight: '500' as TextStyle['fontWeight'],
    textTransform: 'uppercase' as TextStyle['textTransform'],
  },
  labelSmall: {
    fontFamily: fonts.sans.medium,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 1.0,
    fontWeight: '500' as TextStyle['fontWeight'],
    textTransform: 'uppercase' as TextStyle['textTransform'],
  },

  // Caption
  caption: {
    fontFamily: fonts.sans.regular,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.3,
    fontWeight: '400' as TextStyle['fontWeight'],
  },

  // Fashion editorial accent — italic serif for quotes/context
  editorialItalic: {
    fontFamily: fonts.serif.italic,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0.1,
    fontWeight: '400' as TextStyle['fontWeight'],
  },
} as const;
