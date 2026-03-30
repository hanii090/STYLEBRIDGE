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
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import { getMe } from '../services/api';
import { supabase } from '../services/supabase';
import { useStore } from '../store/useStore';

const { height: SH } = Dimensions.get('window');

export default function SplashScreen() {
  const router = useRouter();
  const { setCurrentUser } = useStore();

  const containerOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.72);
  const logoOpacity = useSharedValue(0);
  const ringScale = useSharedValue(0.85);
  const ringOpacity = useSharedValue(0);
  const textOpacity = useSharedValue(0);
  const textY = useSharedValue(14);
  const bottomOpacity = useSharedValue(0);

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

  useEffect(() => {
    containerOpacity.value = withTiming(1, { duration: 300 });
    logoOpacity.value = withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) });
    logoScale.value = withSequence(
      withSpring(1.06, { damping: 10, stiffness: 140 }),
      withSpring(1, { damping: 16, stiffness: 120 }),
    );
    ringOpacity.value = withDelay(200, withTiming(1, { duration: 600 }));
    ringScale.value = withDelay(
      200,
      withSequence(
        withSpring(1, { damping: 14, stiffness: 70 }),
        withDelay(
          600,
          withRepeat(
            withSequence(
              withTiming(1.07, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
              withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
            ),
            -1,
            false,
          ),
        ),
      ),
    );
    textOpacity.value = withDelay(320, withTiming(1, { duration: 450 }));
    textY.value = withDelay(320, withSpring(0, { damping: 16, stiffness: 110 }));
    bottomOpacity.value = withDelay(600, withTiming(1, { duration: 500 }));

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
        // proceed to onboarding
      }
      router.replace('/onboarding' as any);
    };

    const timer = setTimeout(decide, 1800);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Animated.View style={[styles.container, { opacity: containerOpacity }]}>
      {/* Dark luxury background */}
      <LinearGradient
        colors={['#1C130A', '#0D0B06', '#000000']}
        style={StyleSheet.absoluteFill}
        locations={[0, 0.5, 1]}
      />

      {/* Radial warm glow */}
      <View style={styles.glowContainer}>
        <LinearGradient
          colors={[colors.accent.primary + '22', colors.accent.primary + '00']}
          style={styles.glow}
          start={{ x: 0.5, y: 0.5 }}
          end={{ x: 1, y: 1 }}
        />
      </View>

      {/* Center group */}
      <View style={styles.centerGroup}>
        {/* Single breathing ring */}
        <Animated.View style={[styles.ring, ringStyle]} />

        {/* Logo mark */}
        <Animated.View style={[styles.logoWrap, logoStyle]}>
          <LinearGradient
            colors={[colors.accent.gradient1, colors.accent.gradient2]}
            style={styles.logoBox}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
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
const RING_SIZE = 152;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  glowContainer: {
    position: 'absolute',
    width: SH * 0.55,
    height: SH * 0.55,
    top: SH * 0.18,
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
  },
  glow: {
    width: '100%',
    height: '100%',
    borderRadius: SH * 0.275,
  },
  centerGroup: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: 1,
    borderColor: colors.accent.primary + '28',
  },
  logoWrap: {
    marginBottom: 28,
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 28,
    elevation: 20,
  },
  logoBox: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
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
    color: '#F2EEE7',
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
    fontSize: 11,
    color: colors.accent.primary,
    letterSpacing: 2.8,
    textTransform: 'uppercase',
    opacity: 0.8,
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
    color: 'rgba(255,255,255,0.28)',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
});
