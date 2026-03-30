// app/index.tsx — Light splash screen
import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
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
import * as Haptics from 'expo-haptics';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import { getMe } from '../services/api';
import { supabase } from '../services/supabase';
import { useStore } from '../store/useStore';

export default function SplashScreen() {
  const router = useRouter();
  const { setCurrentUser } = useStore();

  const containerOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.75);
  const logoOpacity = useSharedValue(0);
  const textOpacity = useSharedValue(0);
  const textY = useSharedValue(12);
  const bottomOpacity = useSharedValue(0);

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
    opacity: logoOpacity.value,
  }));
  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textY.value }],
  }));
  const bottomStyle = useAnimatedStyle(() => ({ opacity: bottomOpacity.value }));

  useEffect(() => {
    containerOpacity.value = withTiming(1, { duration: 280 });
    logoOpacity.value = withTiming(1, { duration: 460, easing: Easing.out(Easing.cubic) });
    logoScale.value = withSequence(
      withSpring(1.05, { damping: 11, stiffness: 130 }),
      withSpring(1, { damping: 18, stiffness: 120 }),
    );
    textOpacity.value = withDelay(300, withTiming(1, { duration: 420 }));
    textY.value = withDelay(300, withSpring(0, { damping: 18, stiffness: 110 }));
    bottomOpacity.value = withDelay(560, withTiming(1, { duration: 460 }));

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
            // getMe() failed — but session is valid; build minimal user so
            // isAuthenticated = true and the tab auth guard doesn't kick in
          }
          // Fallback: session exists but profile fetch failed — set user from session
          const u = session.user;
          setCurrentUser({
            id: u.id,
            email: u.email ?? '',
            name: u.user_metadata?.name ?? u.email?.split('@')[0] ?? 'User',
            member_since: u.created_at ?? new Date().toISOString(),
          });
          router.replace('/(tabs)');
          return;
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
      {/* Warm off-white background */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#FAF8F5' }]} />

      {/* Subtle warm radial hint — very faint */}
      <View style={styles.glowContainer} pointerEvents="none">
        <LinearGradient
          colors={[colors.accent.primary + '10', 'transparent']}
          style={styles.glow}
          start={{ x: 0.5, y: 0.5 }}
          end={{ x: 1, y: 1 }}
        />
      </View>

      {/* Center group */}
      <View style={styles.centerGroup}>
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FAF8F5',
  },
  glowContainer: {
    position: 'absolute',
    width: 320,
    height: 320,
    top: '20%',
    alignSelf: 'center',
  },
  glow: {
    width: '100%',
    height: '100%',
    borderRadius: 160,
  },
  centerGroup: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWrap: {
    marginBottom: 24,
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
    elevation: 12,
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
    color: colors.text.primary,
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
    opacity: 0.6,
  },
  tagline: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 11,
    color: colors.accent.primary,
    letterSpacing: 2.8,
    textTransform: 'uppercase',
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
    color: colors.text.tertiary,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
});
