// app/onboarding/index.tsx — Cinematic welcome screen
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, Pressable } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';

const { width: W } = Dimensions.get('window');

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const logoScale  = useSharedValue(0.7);
  const logoOpacity = useSharedValue(0);
  const ring1 = useSharedValue(0.6);
  const ring2 = useSharedValue(0.6);
  const textOpacity = useSharedValue(0);
  const tagOpacity  = useSharedValue(0);
  const btnOpacity  = useSharedValue(0);

  useEffect(() => {
    logoScale.value  = withSpring(1, { damping: 14, stiffness: 120 });
    logoOpacity.value = withTiming(1, { duration: 700 });
    ring1.value = withDelay(300, withSpring(1, { damping: 12, stiffness: 80 }));
    ring2.value = withDelay(500, withSpring(1, { damping: 12, stiffness: 80 }));
    textOpacity.value = withDelay(600, withTiming(1, { duration: 500 }));
    tagOpacity.value  = withDelay(900, withTiming(1, { duration: 500 }));
    btnOpacity.value  = withDelay(1200, withTiming(1, { duration: 400 }));
  }, []);

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
    opacity: logoOpacity.value,
  }));
  const ring1Style = useAnimatedStyle(() => ({
    transform: [{ scale: ring1.value }],
    opacity: ring1.value * 0.15,
  }));
  const ring2Style = useAnimatedStyle(() => ({
    transform: [{ scale: ring2.value }],
    opacity: ring2.value * 0.08,
  }));
  const textStyle  = useAnimatedStyle(() => ({ opacity: textOpacity.value }));
  const tagStyle   = useAnimatedStyle(() => ({ opacity: tagOpacity.value }));
  const btnStyle   = useAnimatedStyle(() => ({ opacity: btnOpacity.value }));

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Decorative rings */}
      <Animated.View style={[styles.ring, styles.ring2, ring2Style]} />
      <Animated.View style={[styles.ring, styles.ring1, ring1Style]} />

      {/* Logo mark */}
      <Animated.View style={[styles.logoWrap, logoStyle]}>
        <LinearGradient
          colors={[colors.accent.gradient1, colors.accent.gradient2]}
          style={styles.logoGrad}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Text style={styles.logoLetters}>SB</Text>
        </LinearGradient>
      </Animated.View>

      {/* Brand name */}
      <Animated.View style={[styles.textBlock, textStyle]}>
        <Text style={styles.brandName}>STYLE BRIDGE</Text>
      </Animated.View>

      {/* Tagline */}
      <Animated.View style={tagStyle}>
        <Text style={styles.tagline}>Where cultures meet,{`\n`}style translates.</Text>
      </Animated.View>

      {/* Decorative divider */}
      <View style={styles.divider} />

      {/* CTA */}
      <Animated.View style={[styles.btnWrap, btnStyle]}>
        <Pressable
          style={styles.ctaBtn}
          onPress={() => router.push('/onboarding/slides')}
        >
          <LinearGradient
            colors={[colors.accent.gradient1, colors.accent.gradient2]}
            style={styles.ctaGrad}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.ctaText}>Discover Your Style</Text>
          </LinearGradient>
        </Pressable>

        <Pressable
          style={styles.skipBtn}
          onPress={() => router.push('/onboarding/auth-choice')}
        >
          <Text style={styles.skipText}>I already have an account</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  ring: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: colors.accent.primary,
  },
  ring1: { width: W * 1.1, height: W * 1.1 },
  ring2: { width: W * 1.6, height: W * 1.6 },
  logoWrap: { marginBottom: 8 },
  logoGrad: {
    width: 96,
    height: 96,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 12,
  },
  logoLetters: {
    fontSize: 40,
    fontWeight: '700',
    color: '#FFF',
    letterSpacing: 1,
  },
  textBlock: { alignItems: 'center' },
  brandName: {
    ...typography.labelMedium,
    fontSize: 13,
    letterSpacing: 6,
    color: colors.text.secondary,
    textTransform: 'uppercase',
  },
  tagline: {
    ...typography.displaySmall,
    color: colors.text.primary,
    textAlign: 'center',
    lineHeight: 36,
    paddingHorizontal: 32,
  },
  divider: {
    width: 40,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.accent.primary,
    opacity: 0.4,
    marginVertical: 8,
  },
  btnWrap: {
    alignItems: 'center',
    gap: 16,
    width: '100%',
    paddingHorizontal: 24,
    marginTop: 8,
  },
  ctaBtn: { width: '100%', borderRadius: 16, overflow: 'hidden' },
  ctaGrad: {
    paddingVertical: 18,
    alignItems: 'center',
    borderRadius: 16,
  },
  ctaText: {
    ...typography.labelLarge,
    color: '#FFF',
    fontSize: 16,
    letterSpacing: 0.3,
  },
  skipBtn: { paddingVertical: 8 },
  skipText: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
  },
});
