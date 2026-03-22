// app/onboarding/index.tsx — Premium welcome screen (Professional Design)
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, useWindowDimensions, Platform } from 'react-native';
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
  FadeIn,
  FadeInDown,
  FadeInUp,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { typography, fonts } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { ArrowRight, Camera, Sparkle, Heart } from '../../icons';
import * as Haptics from 'expo-haptics';

// Floating particle effect
function FloatingParticle({ delay, x, size }: { delay: number; x: number; size: number }) {
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(0);
  
  useEffect(() => {
    translateY.value = withDelay(delay, withRepeat(
      withTiming(-400, { duration: 8000, easing: Easing.linear }), -1, false
    ));
    opacity.value = withDelay(delay, withRepeat(
      withSequence(
        withTiming(0.6, { duration: 2000 }),
        withTiming(0.3, { duration: 4000 }),
        withTiming(0, { duration: 2000 }),
      ), -1, false
    ));
  }, []);
  
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));
  
  return (
    <Animated.View style={[{
      position: 'absolute',
      left: `${x}%` as any,
      bottom: -20,
      width: size,
      height: size,
      borderRadius: size / 2,
      backgroundColor: colors.accent.primary,
    }, style]} />
  );
}

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();

  const logoScale = useSharedValue(0.5);
  const logoOpacity = useSharedValue(0);

  useEffect(() => {
    logoScale.value = withDelay(300, withSpring(1, { damping: 12, stiffness: 100 }));
    logoOpacity.value = withDelay(300, withTiming(1, { duration: 600 }));
  }, []);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const FEATURES = [
    { icon: Camera, label: 'Screenshot any outfit', color: colors.accent.primary },
    { icon: Sparkle, label: 'AI tries it on you', color: colors.metallic.gold },
    { icon: Heart, label: 'Save & share looks', color: colors.metallic.rose },
  ];

  return (
    <View style={styles.container}>
      {/* Background gradient */}
      <LinearGradient
        colors={['#1A1512', '#0D0B09', '#000000']}
        style={StyleSheet.absoluteFillObject}
        locations={[0, 0.5, 1]}
      />
      
      {/* Subtle gradient overlay */}
      <LinearGradient
        colors={['transparent', 'rgba(183,135,98,0.08)', 'transparent']}
        style={[StyleSheet.absoluteFillObject, { transform: [{ rotate: '45deg' }] }]}
      />

      {/* Floating particles */}
      {[10, 25, 40, 55, 70, 85].map((x, i) => (
        <FloatingParticle key={i} delay={i * 800} x={x} size={4 + (i % 3) * 2} />
      ))}

      {/* Main content */}
      <View style={[styles.content, { paddingTop: insets.top + 60 }]}>
        {/* Logo mark */}
        <Animated.View style={[styles.logoWrap, logoStyle]}>
          <View style={styles.logoGlow} />
          <LinearGradient
            colors={[colors.accent.gradient1, colors.accent.gradient2]}
            style={styles.logoMark}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.logoLetter} allowFontScaling={false}>Z</Text>
          </LinearGradient>
        </Animated.View>

        {/* Brand name */}
        <Animated.View entering={FadeInDown.delay(500).duration(600)}>
          <Text style={styles.brandName} allowFontScaling={false}>Zeba</Text>
          <Text style={styles.tagline}>Virtual Try-On for Pakistan</Text>
        </Animated.View>

        {/* Subtitle */}
        <Animated.View entering={FadeInDown.delay(700).duration(600)} style={styles.subtitleWrap}>
          <Text style={styles.subtitle}>
            See an outfit on social media?{'\n'}
            Try it on yourself instantly with AI.
          </Text>
        </Animated.View>

        {/* Feature list */}
        <Animated.View entering={FadeInUp.delay(900).duration(600)} style={styles.featureList}>
          {FEATURES.map((f, i) => (
            <Animated.View 
              key={i} 
              entering={FadeInUp.delay(1000 + i * 100).duration(400)}
              style={styles.featureItem}
            >
              <View style={[styles.featureIconWrap, { backgroundColor: f.color + '15' }]}>
                <f.icon size={18} color={f.color} weight="fill" />
              </View>
              <Text style={styles.featureLabel}>{f.label}</Text>
            </Animated.View>
          ))}
        </Animated.View>
      </View>

      {/* Bottom CTAs */}
      <Animated.View 
        entering={FadeInUp.delay(1200).duration(600)} 
        style={[styles.bottomContent, { paddingBottom: insets.bottom + 24 }]}
      >
        {/* Pakistan badge */}
        <View style={styles.regionBadge}>
          <Text style={styles.regionFlag}>🇵🇰</Text>
          <Text style={styles.regionText}>Made for Pakistan</Text>
        </View>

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
            <ArrowRight size={20} color="#FFFFFF" weight="bold" />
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
    backgroundColor: '#000000',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  logoWrap: {
    marginBottom: 24,
    position: 'relative',
  },
  logoGlow: {
    position: 'absolute',
    top: -20,
    left: -20,
    right: -20,
    bottom: -20,
    borderRadius: 60,
    backgroundColor: colors.accent.primary,
    opacity: 0.15,
  },
  logoMark: {
    width: 88,
    height: 88,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 24,
    elevation: 20,
  },
  logoLetter: {
    fontSize: 42,
    fontFamily: fonts.logo.regular,
    color: '#FFFFFF',
    letterSpacing: 0.5,
    includeFontPadding: false,
  },
  brandName: {
    fontFamily: fonts.logo.regular,
    fontSize: 52,
    color: '#FFFFFF',
    letterSpacing: 3,
    textAlign: 'center',
  },
  tagline: {
    fontFamily: fonts.sans.medium,
    fontSize: 14,
    color: colors.accent.primary,
    textAlign: 'center',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginTop: 8,
  },
  subtitleWrap: {
    marginTop: 28,
    marginBottom: 40,
  },
  subtitle: {
    fontFamily: fonts.sans.regular,
    fontSize: 16,
    color: 'rgba(255,255,255,0.6)',
    textAlign: 'center',
    lineHeight: 24,
  },
  featureList: {
    width: '100%',
    gap: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  featureIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureLabel: {
    fontFamily: fonts.sans.medium,
    fontSize: 15,
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  bottomContent: {
    paddingHorizontal: 24,
    gap: 12,
  },
  regionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 8,
  },
  regionFlag: {
    fontSize: 16,
  },
  regionText: {
    fontFamily: fonts.sans.medium,
    fontSize: 12,
    color: 'rgba(255,255,255,0.4)',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  ctaBtn: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 12,
  },
  ctaGrad: {
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  ctaText: {
    fontFamily: fonts.sans.semiBold,
    color: '#FFFFFF',
    fontSize: 17,
    letterSpacing: 0.5,
  },
  loginBtn: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  loginText: {
    fontFamily: fonts.sans.medium,
    fontSize: 14,
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 0.2,
  },
});
