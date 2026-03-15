// icons/JhalakLogo.tsx — Jhalak brand logo using Meghan font
import React from 'react';
import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';

interface JhalakLogoProps {
  size?: number;
  color?: string;
  gradient?: boolean;
  style?: any;
}

export function JhalakLogo({ size = 36, color, gradient = true, style }: JhalakLogoProps) {
  const textStyle = {
    fontFamily: fonts.logo.regular,
    fontSize: size,
    lineHeight: size * 1.2,
    letterSpacing: 1,
    color: color || colors.accent.primary,
  };

  if (!gradient) {
    return (
      <Text style={[textStyle, style]} allowFontScaling={false}>
        Jhalak
      </Text>
    );
  }

  // Gradient text using MaskedView if available, fallback to solid color
  return (
    <View style={style}>
      <Text style={textStyle} allowFontScaling={false}>
        Jhalak
      </Text>
    </View>
  );
}

export function JhalakLogoMark({ size = 48, style }: { size?: number; style?: any }) {
  return (
    <LinearGradient
      colors={[colors.accent.gradient1, colors.accent.gradient2]}
      style={[
        {
          width: size,
          height: size,
          borderRadius: size * 0.27,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: colors.accent.primary,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.35,
          shadowRadius: 10,
          elevation: 8,
        },
        style,
      ]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <Text
        style={{
          fontFamily: fonts.logo.regular,
          fontSize: size * 0.48,
          color: colors.text.inverse,
          letterSpacing: 0.5,
        }}
        allowFontScaling={false}
      >
        J
      </Text>
    </LinearGradient>
  );
}
