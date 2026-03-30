// app/index.tsx — Premium splash screen with guaranteed navigation
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withDelay,
  withSpring,
  withSequence,
  withRepeat,
  Easing,
  interpolate,
  FadeIn,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { colors } from '../theme/colors';
import { typography, fonts } from '../theme/typography';
import { getMe } from '../services/api';
import { supabase } from '../services/supabase';
import { useStore } from '../store/useStore';

const { width: SW, height: SH } = Dimensions.get('window');

// Orbiting accent dot
function OrbitDot({ radius, delay, size, opacity }: { radius: number; delay: number; size: number; opacity: number }) {
  const angle = useSharedValue(0);
  useEffect(() => {
    angle.value = withDelay(
      delay,
      withRepeat(withTiming(Math.PI * 2, { duration: 8000, easing: Easing.linear }), -1, false),
    );
  }, []);
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: Math.cos(angle.value) * radius },
      { translateY: Math.sin(angle.value) * radius },
    ],
    opacity,
  }));
  return (
    <Animated.View style={[{
      position: 'absolute',
      width: size, height: size, borderRadius: size / 2,
      backgroundColor: colors.accent.primary,
    }, style]} />
  );
}

export default function SplashScreen() {
  const router = useRouter();
  const { setCurrentUser } = useStore();

  // Animation values
  const containerOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.7);
  const logoOpacity = useSharedValue(0);
  const ringScale = useSharedValue(0.8);
  const ringOpacity = useSharedValue(0);
  const textOpacity = useSharedValue(0);
  const textY = useSharedValue(16);
  const bottomOpacity = useSharedValue(0);
  const shimmerX = useSharedValue(-100);

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
    opacity: logoOpacity.value,
  }));
  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
    opacity: ringOpacity.value,
  }));
  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textY.value }],
  }));
  const bottomStyle = useAnimatedStyle(() => ({ opacity: bottomOpacity.value }));
  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmerX.value }],
  }));

  useEffect(() => {
    // Entrance sequence
    containerOpacity.value = withTiming(1, { duration: 300 });
    logoOpacity.value = withTiming(1, { duration: 400, easing: Easing.out(Easing.cubic) });
    logoScale.value = withSequence(
      withSpring(1.1, { damping: 9, stiffness: 160 }),
      withSpring(1, { damping: 14, stiffness: 120 }),
    );
    ringOpacity.value = withDelay(150, withTiming(1, { duration: 500 }));
    // Entrance spring → then continuous pulse (single assignment, no cancellation)
    ringScale.value = withDelay(
      150,
      withSequence(
        withSpring(1, { damping: 12, stiffness: 80 }),
        withDelay(
          500,
          withRepeat(
            withSequence(
              withTiming(1.06, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
              withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
            ),
            -1,
            false,
          ),
        ),
      ),
    );
    textOpacity.value = withDelay(280, withTiming(1, { duration: 400 }));
    textY.value = withDelay(280, withSpring(0, { damping: 14, stiffness: 120 }));
    bottomOpacity.value = withDelay(550, withTiming(1, { duration: 450 }));

    // Shimmer sweep on logo
    shimmerX.value = withDelay(
      600,
      withRepeat(
        withSequence(
          withTiming(100, { duration: 900, easing: Easing.inOut(Easing.quad) }),
          withTiming(-100, { duration: 0 }),
        ),
        -1,
        false,
      ),
    );

    // CRITICAL: Always navigate within 2.5s max — no infinite hangs
    const getSessionWithTimeout = (): Promise<any> =>
      Promise.race([
        supabase.auth.getSession(),
        new Promise<{ data: { session: null } }>((resolve) =>
          setTimeout(() => resolve({ data: { session: null } }), 2000)
        ),
      ]);

    const decide = async () => {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        const { data: { session } } = await getSessionWithTimeout();
        if (session) {
          try {
            const res = await Promise.race([
              getMe(),
              new Promise<null>((resolve) => setTimeout(() => resolve(null), 2000)),
            ]);
            if (res?.user) {
              setCurrentUser(res.user);
              router.replace('/(tabs)');
              return;
            }
          } catch {
            router.replace('/(tabs)');
            return;
          }
        }
      } catch {
        // Any error — proceed to onboarding
      }
      router.replace('/onboarding' as any);
    };

    const timer = setTimeout(decide, 1600);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Animated.View style={[styles.container, { opacity: containerOpacity }]}>
      {/* Dark luxury background */}
      <LinearGradient
        colors={['#1A1108', '#0D0B06', '#000000']}
        style={StyleSheet.absoluteFill}
        locations={[0, 0.5, 1]}
      />

      {/* Radial warm glow behind logo */}
      <View style={styles.glowContainer}>
        <LinearGradient
          colors={[colors.accent.primary + '28', colors.accent.primary + '00']}
          style={styles.glow}
          start={{ x: 0.5, y: 0.5 }}
          end={{ x: 1, y: 1 }}
        />
      </View>

      {/* Center group */}
      <View style={styles.centerGroup}>
        {/* Animated ring */}
        <Animated.View style={[styles.ringOuter, ringStyle]}>
          <View style={styles.ringInner} />
        </Animated.View>

        {/* Orbiting accent dots */}
        <OrbitDot radius={56} delay={0} size={5} opacity={0.5} />
        <OrbitDot radius={56} delay={2700} size={3.5} opacity={0.35} />
        <OrbitDot radius={56} delay={5400} size={4} opacity={0.4} />

        {/* Logo mark */}
        <Animated.View style={[styles.logoWrap, logoStyle]}>
          <LinearGradient
            colors={[colors.accent.gradient1, colors.accent.gradient2]}
            style={styles.logoBox}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            {/* Shimmer overlay */}
            <Animated.View style={[styles.shimmer, shimmerStyle]} />
            <Text style={styles.logoLetter} allowFontScaling={false}>Z</Text>
          </LinearGradient>
        </Animated.View>

        {/* Brand text */}
        <Animated.View style={[styles.brandBlock, textStyle]}>
          <Text style={styles.brandName} allowFontScaling={false}>Zeba</Text>
          <View style={styles.taglineRow}>
            <View style={styles.taglineDot} />
            <Text style={styles.tagline}>Virtual Try-On</Text>
            <View style={styles.taglineDot} />
          </View>
        </Animated.View>
      </View>

      {/* Bottom */}
      <Animated.View style={[styles.bottom, bottomStyle]}>
        <Text style={styles.bottomFlag}>🇵🇰</Text>
        <Text style={styles.bottomText}>Made for Pakistan</Text>
      </Animated.View>
    </Animated.View>
  );
}

const LOGO_SIZE = 76;
const RING_SIZE = 148;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  glowContainer: {
    position: 'absolute',
    width: SH * 0.6,
    height: SH * 0.6,
    top: SH * 0.15,
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
  },
  glow: {
    width: '100%',
    height: '100%',
    borderRadius: SH * 0.3,
  },
  centerGroup: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 0,
  },
  ringOuter: {
    position: 'absolute',
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: 1,
    borderColor: colors.accent.primary + '30',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ringInner: {
    width: RING_SIZE - 24,
    height: RING_SIZE - 24,
    borderRadius: (RING_SIZE - 24) / 2,
    borderWidth: 1,
    borderColor: colors.accent.primary + '15',
  },
  logoWrap: {
    marginBottom: 28,
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 24,
    elevation: 20,
  },
  logoBox: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  shimmer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 40,
    backgroundColor: 'rgba(255,255,255,0.15)',
    transform: [{ skewX: '-20deg' }],
  },
  logoLetter: {
    fontFamily: fonts.logo.regular,
    fontSize: 38,
    color: '#FFFFFF',
    letterSpacing: 0.5,
    includeFontPadding: false,
  },
  brandBlock: {
    alignItems: 'center',
    gap: 10,
  },
  brandName: {
    fontFamily: fonts.logo.regular,
    fontSize: 34,
    color: '#FFFFFF',
    letterSpacing: 3,
  },
  taglineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  taglineDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors.accent.primary,
    opacity: 0.7,
  },
  tagline: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    color: colors.accent.primary,
    letterSpacing: 2.5,
    textTransform: 'uppercase',
    opacity: 0.85,
  },
  bottom: {
    position: 'absolute',
    bottom: 52,
    alignItems: 'center',
    gap: 6,
  },
  bottomFlag: {
    fontSize: 18,
  },
  bottomText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 11,
    color: 'rgba(255,255,255,0.3)',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
});
