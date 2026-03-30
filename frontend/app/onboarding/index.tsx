// app/onboarding/index.tsx — Premium dark fashion welcome screen
import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Dimensions,
  Platform,
} from 'react-native';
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
  FadeInDown,
  FadeInUp,
  ZoomIn,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/typography';
import { ArrowRight, Camera, Sparkle, Heart } from '../../icons';
import * as Haptics from 'expo-haptics';

const { width: W, height: H } = Dimensions.get('window');

// Floating particle
function Particle({ x, delay, size }: { x: number; delay: number; size: number }) {
  const y = useSharedValue(H * 0.1);
  const opacity = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(
      delay,
      withRepeat(withTiming(-80, { duration: 9000 + delay * 0.3, easing: Easing.linear }), -1, false),
    );
    opacity.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(0.55, { duration: 2500 }),
          withTiming(0.2, { duration: 4000 }),
          withTiming(0, { duration: 2500 }),
        ),
        -1,
        false,
      ),
    );
  }, []);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }],
    opacity: opacity.value,
  }));
  return (
    <Animated.View
      style={[{
        position: 'absolute',
        left: `${x}%` as any,
        bottom: -size,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.accent.primary,
      }, style]}
    />
  );
}

// Feature pill row
function FeaturePill({
  icon: Icon,
  label,
  accent,
  delay,
}: {
  icon: React.ComponentType<any>;
  label: string;
  accent: string;
  delay: number;
}) {
  return (
    <Animated.View entering={FadeInUp.delay(delay).duration(420).springify()} style={styles.featureItem}>
      <View style={[styles.featureIconWrap, { backgroundColor: accent + '18' }]}>
        <Icon size={18} color={accent} weight="fill" />
      </View>
      <Text style={styles.featureLabel}>{label}</Text>
    </Animated.View>
  );
}

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const logoScale = useSharedValue(0.4);
  const logoOpacity = useSharedValue(0);
  const glowPulse = useSharedValue(0);

  useEffect(() => {
    logoScale.value = withDelay(200, withSpring(1, { damping: 11, stiffness: 100 }));
    logoOpacity.value = withDelay(200, withTiming(1, { duration: 500 }));
    glowPulse.value = withDelay(
      600,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      ),
    );
  }, []);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(glowPulse.value, [0, 1], [0.12, 0.28]),
    transform: [{ scale: interpolate(glowPulse.value, [0, 1], [1, 1.2]) }],
  }));

  const PARTICLES = [8, 18, 32, 48, 63, 77, 90];
  const FEATURES = [
    { icon: Camera,  label: 'Screenshot any outfit from social media', accent: colors.accent.primary },
    { icon: Sparkle, label: 'AI fits it onto your photo instantly',    accent: colors.metallic.gold  },
    { icon: Heart,   label: 'Save & share your best looks',           accent: colors.metallic.rose  },
  ];

  return (
    <View style={styles.root}>
      {/* Background gradient */}
      <LinearGradient
        colors={['#1E1610', '#0D0B07', '#000000']}
        style={StyleSheet.absoluteFillObject}
        locations={[0, 0.45, 1]}
      />

      {/* Diagonal warm shimmer */}
      <LinearGradient
        colors={['transparent', colors.accent.primary + '08', 'transparent']}
        style={[StyleSheet.absoluteFillObject, { transform: [{ rotate: '-30deg' }, { scaleX: 1.6 }] }]}
      />

      {/* Floating particles */}
      {PARTICLES.map((x, i) => (
        <Particle key={i} x={x} delay={i * 600} size={3 + (i % 3) * 1.5} />
      ))}

      {/* Main scrollable content */}
      <View style={[styles.content, { paddingTop: insets.top + 48 }]}>

        {/* Logo area */}
        <Animated.View style={[styles.logoArea, logoStyle]}>
          {/* Glow halo */}
          <Animated.View style={[styles.logoGlow, glowStyle]} />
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
        <Animated.View entering={FadeInDown.delay(420).duration(500)}>
          <Text style={styles.brandName} allowFontScaling={false}>Zeba</Text>
        </Animated.View>

        {/* Tagline */}
        <Animated.View entering={FadeInDown.delay(540).duration(500)} style={styles.taglineWrap}>
          <View style={styles.taglinePill}>
            <Text style={styles.taglineText}>🇵🇰  Virtual Try-On for Pakistan</Text>
          </View>
        </Animated.View>

        {/* Headline */}
        <Animated.View entering={FadeInDown.delay(660).duration(500)} style={styles.headlineWrap}>
          <Text style={styles.headline}>
            See an outfit online?{'\n'}
            <Text style={styles.headlineAccent}>Try it on yourself</Text>
            {' '}with AI.
          </Text>
        </Animated.View>

        {/* Feature list */}
        <View style={styles.featureList}>
          {FEATURES.map((f, i) => (
            <FeaturePill key={i} icon={f.icon} label={f.label} accent={f.accent} delay={820 + i * 120} />
          ))}
        </View>
      </View>

      {/* Bottom CTAs — fixed above safe area */}
      <Animated.View
        entering={FadeInUp.delay(1080).duration(520)}
        style={[styles.bottomSection, { paddingBottom: insets.bottom + 28 }]}
      >
        {/* Trust signal */}
        <View style={styles.trustRow}>
          <View style={styles.trustDot} />
          <Text style={styles.trustText}>Free to start · Sign up in 30 seconds</Text>
          <View style={styles.trustDot} />
        </View>

        {/* Primary CTA */}
        <Pressable
          style={styles.ctaBtn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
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

        {/* Sign in link */}
        <Pressable
          style={styles.signInBtn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            router.push('/onboarding/auth-choice');
          }}
          accessibilityLabel="Sign in to existing account"
          accessibilityRole="button"
        >
          <Text style={styles.signInText}>Already have an account?{' '}</Text>
          <Text style={styles.signInLink}>Sign In</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const LOGO_SIZE = 90;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  logoArea: {
    marginBottom: 28,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoGlow: {
    position: 'absolute',
    width: LOGO_SIZE + 56,
    height: LOGO_SIZE + 56,
    borderRadius: (LOGO_SIZE + 56) / 2,
    backgroundColor: colors.accent.primary,
  },
  logoMark: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.55,
    shadowRadius: 28,
    elevation: 24,
  },
  logoLetter: {
    fontSize: 44,
    fontFamily: fonts.logo.regular,
    color: '#FFFFFF',
    letterSpacing: 0.5,
    includeFontPadding: false,
  },
  brandName: {
    fontFamily: fonts.logo.regular,
    fontSize: 54,
    color: '#FFFFFF',
    letterSpacing: 4,
    textAlign: 'center',
    marginBottom: 16,
  },
  taglineWrap: {
    marginBottom: 24,
  },
  taglinePill: {
    backgroundColor: colors.accent.primary + '20',
    borderWidth: 1,
    borderColor: colors.accent.primary + '35',
    borderRadius: 100,
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  taglineText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    color: colors.accent.primary,
    letterSpacing: 0.8,
    textAlign: 'center',
  },
  headlineWrap: {
    marginBottom: 32,
  },
  headline: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 16,
    color: 'rgba(255,255,255,0.55)',
    textAlign: 'center',
    lineHeight: 26,
  },
  headlineAccent: {
    fontFamily: 'DMSans_600SemiBold',
    color: 'rgba(255,255,255,0.88)',
  },
  featureList: {
    width: '100%',
    gap: 10,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: 18,
    paddingVertical: 15,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  featureIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  featureLabel: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: 'rgba(255,255,255,0.80)',
    flex: 1,
    lineHeight: 20,
  },
  bottomSection: {
    paddingHorizontal: 24,
    gap: 12,
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 4,
  },
  trustDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  trustText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 11,
    color: 'rgba(255,255,255,0.30)',
    letterSpacing: 0.3,
  },
  ctaBtn: {
    width: '100%',
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
    elevation: 14,
  },
  ctaGrad: {
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  ctaText: {
    fontFamily: 'DMSans_600SemiBold',
    color: '#FFFFFF',
    fontSize: 17,
    letterSpacing: 0.4,
  },
  signInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  signInText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: 'rgba(255,255,255,0.40)',
  },
  signInLink: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 14,
    color: colors.accent.primary,
  },
});
