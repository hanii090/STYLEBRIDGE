// app/onboarding/index.tsx — Premium welcome screen (Mobbin-inspired)
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withDelay,
  withSpring,
  withRepeat,
  withSequence,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { typography, fonts } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { ArrowRight } from '../../icons';
import * as Haptics from 'expo-haptics';

// Floating orb component for ambient background
function FloatingOrb({ delay, x, y, size, color }: { delay: number; x: number; y: number; size: number; color: string }) {
  const anim = useSharedValue(0);
  useEffect(() => {
    anim.value = withDelay(delay, withRepeat(
      withSequence(
        withTiming(1, { duration: 4000, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 4000, easing: Easing.inOut(Easing.sin) }),
      ), -1, true
    ));
  }, []);
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(anim.value, [0, 1], [0, -20]) },
      { scale: interpolate(anim.value, [0, 1], [1, 1.15]) },
    ],
    opacity: interpolate(anim.value, [0, 1], [0.15, 0.3]),
  }));
  return (
    <Animated.View style={[{ position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: size / 2, backgroundColor: color }, style]} />
  );
}

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();

  // Staggered entrance animations
  const logoScale = useSharedValue(0.3);
  const logoOpacity = useSharedValue(0);
  const logoRotate = useSharedValue(-8);
  const titleOpacity = useSharedValue(0);
  const titleY = useSharedValue(24);
  const subtitleOpacity = useSharedValue(0);
  const subtitleY = useSharedValue(16);
  const featsOpacity = useSharedValue(0);
  const featsY = useSharedValue(20);
  const btnOpacity = useSharedValue(0);
  const btnY = useSharedValue(30);

  useEffect(() => {
    // Logo: bounce in with slight rotation
    logoScale.value = withDelay(200, withSpring(1, { damping: 12, stiffness: 100 }));
    logoOpacity.value = withDelay(200, withTiming(1, { duration: 500 }));
    logoRotate.value = withDelay(200, withSpring(0, { damping: 14, stiffness: 90 }));
    // Title
    titleOpacity.value = withDelay(600, withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) }));
    titleY.value = withDelay(600, withSpring(0, { damping: 20, stiffness: 100 }));
    // Subtitle
    subtitleOpacity.value = withDelay(850, withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) }));
    subtitleY.value = withDelay(850, withSpring(0, { damping: 20, stiffness: 100 }));
    // Features
    featsOpacity.value = withDelay(1100, withTiming(1, { duration: 500 }));
    featsY.value = withDelay(1100, withSpring(0, { damping: 20, stiffness: 100 }));
    // Buttons
    btnOpacity.value = withDelay(1400, withTiming(1, { duration: 500 }));
    btnY.value = withDelay(1400, withSpring(0, { damping: 18, stiffness: 90 }));
  }, []);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }, { rotate: `${logoRotate.value}deg` }],
  }));
  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleY.value }],
  }));
  const subtitleStyle = useAnimatedStyle(() => ({
    opacity: subtitleOpacity.value,
    transform: [{ translateY: subtitleY.value }],
  }));
  const featsStyle = useAnimatedStyle(() => ({
    opacity: featsOpacity.value,
    transform: [{ translateY: featsY.value }],
  }));
  const btnStyle = useAnimatedStyle(() => ({
    opacity: btnOpacity.value,
    transform: [{ translateY: btnY.value }],
  }));

  const FEATURES = [
    { icon: '📸', label: 'Screenshot any outfit' },
    { icon: '✨', label: 'AI tries it on you' },
    { icon: '💾', label: 'Save & share looks' },
  ];

  return (
    <View style={styles.container}>
      {/* Background gradient */}
      <LinearGradient
        colors={[colors.bg.primary, '#F3EDE4', colors.bg.secondary]}
        style={StyleSheet.absoluteFillObject}
        locations={[0, 0.5, 1]}
      />

      {/* Ambient floating orbs */}
      <FloatingOrb delay={0} x={W * 0.1} y={H * 0.12} size={120} color={colors.accent.primary} />
      <FloatingOrb delay={1200} x={W * 0.65} y={H * 0.08} size={80} color={colors.metallic.gold} />
      <FloatingOrb delay={600} x={W * 0.7} y={H * 0.35} size={100} color={colors.metallic.rose} />
      <FloatingOrb delay={1800} x={W * 0.05} y={H * 0.42} size={60} color={colors.semantic.success} />

      {/* Main content */}
      <View style={[styles.content, { paddingTop: insets.top + 80 }]}>
        {/* Logo mark */}
        <Animated.View style={[styles.logoWrap, logoStyle]}>
          <LinearGradient
            colors={[colors.accent.gradient1, colors.accent.gradient2]}
            style={styles.logoMark}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.logoLetter} allowFontScaling={false}>Z</Text>
          </LinearGradient>
        </Animated.View>

        {/* Brand name + tagline */}
        <Animated.View style={titleStyle}>
          <Text style={styles.brandName} allowFontScaling={false}>Zeba</Text>
        </Animated.View>

        <Animated.View style={subtitleStyle}>
          <Text style={styles.tagline}>Your AI Style Studio</Text>
          <Text style={styles.subTagline}>
            See an outfit you love on social media?{'\n'}Try it on yourself in seconds with AI.
          </Text>
        </Animated.View>

        {/* Feature pills */}
        <Animated.View style={[styles.featurePills, featsStyle]}>
          {FEATURES.map((f, i) => (
            <View key={i} style={styles.featurePill}>
              <Text style={styles.featureIcon}>{f.icon}</Text>
              <Text style={styles.featureLabel}>{f.label}</Text>
            </View>
          ))}
        </Animated.View>
      </View>

      {/* Bottom CTAs */}
      <Animated.View style={[styles.bottomContent, { paddingBottom: insets.bottom + 32 }, btnStyle]}>
        <Pressable
          style={styles.ctaBtn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push('/onboarding/slides');
          }}
          accessibilityLabel="Get Started"
          accessibilityRole="button"
        >
          <LinearGradient
            colors={[colors.accent.gradient1, colors.accent.gradient2]}
            style={styles.ctaGrad}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.ctaText}>Get Started</Text>
            <ArrowRight size={18} color={colors.text.inverse} weight="bold" />
          </LinearGradient>
        </Pressable>

        <Pressable
          style={styles.loginBtn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push('/onboarding/auth-choice');
          }}
          accessibilityLabel="I already have an account"
          accessibilityRole="button"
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
  content: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  logoWrap: {
    marginBottom: 20,
  },
  logoMark: {
    width: 96,
    height: 96,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.45,
    shadowRadius: 24,
    elevation: 16,
  },
  logoLetter: {
    fontSize: 46,
    fontFamily: fonts.logo.regular,
    color: '#FFFFFF',
    letterSpacing: 0.5,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  brandName: {
    fontFamily: fonts.logo.regular,
    fontSize: 56,
    color: colors.text.primary,
    letterSpacing: 2,
    marginBottom: 16,
    textAlign: 'center',
  },
  tagline: {
    fontFamily: fonts.sans.semiBold,
    fontSize: 18,
    color: colors.text.primary,
    textAlign: 'center',
    letterSpacing: 0.3,
    marginBottom: 10,
  },
  subTagline: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 8,
  },
  featurePills: {
    marginTop: 32,
    gap: 10,
    alignItems: 'center',
    width: '100%',
  },
  featurePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.card.bg,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.card.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
    width: '100%',
    maxWidth: 280,
  },
  featureIcon: {
    fontSize: 18,
  },
  featureLabel: {
    fontFamily: fonts.sans.medium,
    fontSize: 14,
    color: colors.text.primary,
    letterSpacing: 0.1,
  },
  bottomContent: {
    paddingHorizontal: 24,
    gap: 14,
  },
  ctaBtn: {
    width: '100%',
    borderRadius: radius.xl,
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  ctaGrad: {
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: radius.xl,
  },
  ctaText: {
    fontFamily: fonts.sans.semiBold,
    color: colors.text.inverse,
    fontSize: 17,
    letterSpacing: 0.4,
  },
  loginBtn: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  loginText: {
    fontFamily: fonts.sans.medium,
    fontSize: 14,
    color: colors.text.tertiary,
    letterSpacing: 0.2,
  },
});
