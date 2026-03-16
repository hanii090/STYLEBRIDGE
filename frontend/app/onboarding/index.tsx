// app/onboarding/index.tsx — Premium splash screen (Mobbin-inspired)
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withDelay,
  withSpring,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { typography, fonts } from '../../theme/typography';
import * as Haptics from 'expo-haptics';

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: W } = useWindowDimensions();

  // Animation values
  const glowScale = useSharedValue(0.6);
  const glowOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.5);
  const logoOpacity = useSharedValue(0);
  const nameOpacity = useSharedValue(0);
  const nameY = useSharedValue(12);
  const tagOpacity = useSharedValue(0);
  const dividerW = useSharedValue(0);
  const btnOpacity = useSharedValue(0);
  const btnY = useSharedValue(20);

  useEffect(() => {
    // Glow behind logo
    glowScale.value = withDelay(100, withSpring(1, { damping: 20, stiffness: 80 }));
    glowOpacity.value = withDelay(100, withTiming(1, { duration: 800 }));
    // Logo mark
    logoScale.value = withDelay(300, withSpring(1, { damping: 14, stiffness: 120 }));
    logoOpacity.value = withDelay(300, withTiming(1, { duration: 600 }));
    // Brand name
    nameOpacity.value = withDelay(700, withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) }));
    nameY.value = withDelay(700, withSpring(0, { damping: 18, stiffness: 100 }));
    // Tagline
    tagOpacity.value = withDelay(1000, withTiming(1, { duration: 500 }));
    // Divider line
    dividerW.value = withDelay(1100, withTiming(48, { duration: 600, easing: Easing.out(Easing.cubic) }));
    // Buttons
    btnOpacity.value = withDelay(1300, withTiming(1, { duration: 500 }));
    btnY.value = withDelay(1300, withSpring(0, { damping: 18, stiffness: 100 }));
  }, []);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
    transform: [{ scale: glowScale.value }],
  }));
  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));
  const nameStyle = useAnimatedStyle(() => ({
    opacity: nameOpacity.value,
    transform: [{ translateY: nameY.value }],
  }));
  const tagStyle = useAnimatedStyle(() => ({ opacity: tagOpacity.value }));
  const dividerStyle = useAnimatedStyle(() => ({ width: dividerW.value }));
  const btnStyle = useAnimatedStyle(() => ({
    opacity: btnOpacity.value,
    transform: [{ translateY: btnY.value }],
  }));

  return (
    <View style={styles.container}>
      {/* Subtle radial gradient background */}
      <LinearGradient
        colors={[colors.accent.primary + '08', colors.bg.primary, colors.bg.primary]}
        style={StyleSheet.absoluteFillObject}
        locations={[0, 0.5, 1]}
      />

      {/* Center content */}
      <View style={styles.centerContent}>
        {/* Glow ring */}
        <Animated.View style={[styles.glow, glowStyle]}>
          <LinearGradient
            colors={[colors.accent.primary + '18', colors.accent.primary + '04', 'transparent']}
            style={styles.glowGradient}
            start={{ x: 0.5, y: 0.5 }}
            end={{ x: 1, y: 1 }}
          />
        </Animated.View>

        {/* Logo mark */}
        <Animated.View style={logoStyle}>
          <LinearGradient
            colors={[colors.accent.gradient1, colors.accent.gradient2]}
            style={styles.logoMark}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.logoLetter}>J</Text>
          </LinearGradient>
        </Animated.View>

        {/* Brand name */}
        <Animated.View style={nameStyle}>
          <Text style={styles.brandName}>Jhalak</Text>
        </Animated.View>

        {/* Divider */}
        <Animated.View style={[styles.divider, dividerStyle]} />

        {/* Tagline */}
        <Animated.View style={tagStyle}>
          <Text style={styles.tagline}>Your AI Style Studio</Text>
          <Text style={styles.subTagline}>
            Screenshot any outfit. Try it on virtually.{'\n'}Discover your perfect look.
          </Text>
        </Animated.View>
      </View>

      {/* Bottom CTAs */}
      <Animated.View style={[styles.bottomContent, { paddingBottom: insets.bottom + 36 }, btnStyle]}>
        <Pressable
          style={styles.ctaBtn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push('/onboarding/slides');
          }}
        >
          <LinearGradient
            colors={[colors.accent.gradient1, colors.accent.gradient2]}
            style={styles.ctaGrad}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.ctaText}>Get Started</Text>
          </LinearGradient>
        </Pressable>

        <Pressable
          style={styles.loginBtn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push('/onboarding/auth-choice');
          }}
        >
          <Text style={styles.loginText}>I already have an account</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  glow: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    overflow: 'hidden',
  },
  glowGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 140,
  },
  logoMark: {
    width: 88,
    height: 88,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 12,
    marginBottom: 24,
  },
  logoLetter: {
    fontSize: 42,
    fontFamily: fonts.logo.regular,
    color: colors.text.inverse,
    letterSpacing: 0.5,
  },
  brandName: {
    fontFamily: fonts.logo.regular,
    fontSize: 48,
    color: colors.text.primary,
    letterSpacing: 1,
    marginBottom: 16,
  },
  divider: {
    height: 2,
    backgroundColor: colors.accent.primary,
    borderRadius: 1,
    marginBottom: 16,
    opacity: 0.5,
  },
  tagline: {
    ...typography.headlineSmall,
    color: colors.text.primary,
    textAlign: 'center',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  subTagline: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  bottomContent: {
    paddingHorizontal: 28,
    gap: 14,
  },
  ctaBtn: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  ctaGrad: {
    paddingVertical: 18,
    alignItems: 'center',
    borderRadius: 16,
  },
  ctaText: {
    ...typography.labelLarge,
    color: colors.text.inverse,
    fontSize: 17,
    letterSpacing: 0.5,
  },
  loginBtn: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  loginText: {
    ...typography.bodyMedium,
    color: colors.text.tertiary,
  },
});
