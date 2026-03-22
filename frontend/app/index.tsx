// app/index.tsx — Minimal splash screen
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

export default function SplashScreen() {
  const router = useRouter();
  const { setCurrentUser } = useStore();

  // Logo entrance
  const logoScale = useSharedValue(0.6);
  const logoOpacity = useSharedValue(0);
  // Text entrance
  const textOpacity = useSharedValue(0);
  const textY = useSharedValue(20);
  // Subtle pulse on ring
  const ringPulse = useSharedValue(0);
  // Bottom tagline
  const bottomOpacity = useSharedValue(0);

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
    opacity: logoOpacity.value,
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: interpolate(ringPulse.value, [0, 1], [0.15, 0.35]),
    transform: [{ scale: interpolate(ringPulse.value, [0, 1], [1, 1.15]) }],
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textY.value }],
  }));

  const bottomStyle = useAnimatedStyle(() => ({
    opacity: bottomOpacity.value,
  }));

  useEffect(() => {
    // Staggered entrance
    logoOpacity.value = withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) });
    logoScale.value = withSequence(
      withSpring(1.08, { damping: 10, stiffness: 140 }),
      withSpring(1, { damping: 12, stiffness: 100 }),
    );
    textOpacity.value = withDelay(350, withTiming(1, { duration: 500 }));
    textY.value = withDelay(350, withSpring(0, { damping: 14 }));
    bottomOpacity.value = withDelay(700, withTiming(1, { duration: 600 }));

    // Gentle ring pulse
    ringPulse.value = withDelay(300, withRepeat(
      withSequence(
        withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
      ), -1, false,
    ));

    const decide = async () => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        try {
          const res = await getMe();
          if (res.user) {
            setCurrentUser(res.user);
            router.replace('/(tabs)');
            return;
          }
        } catch {
          // fall through
        }
      }
      router.replace('/onboarding' as any);
    };

    const timer = setTimeout(decide, 2200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#FDFBF9', '#F8F3EE', '#F3EDE6']}
        style={StyleSheet.absoluteFill}
      />

      {/* Centered content */}
      <View style={styles.centerGroup}>
        {/* Pulse ring behind logo */}
        <Animated.View style={[styles.ring, ringStyle]} />

        {/* Logo */}
        <Animated.View style={[styles.logoWrap, logoStyle]}>
          <LinearGradient
            colors={[colors.accent.gradient1, colors.accent.gradient2]}
            style={styles.logoBox}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.logoLetter}>Z</Text>
          </LinearGradient>
        </Animated.View>

        {/* Brand text */}
        <Animated.View style={[styles.brandBlock, textStyle]}>
          <Text style={styles.brandName}>Zeba</Text>
          <Text style={styles.brandSub}>Virtual Try-On</Text>
        </Animated.View>
      </View>

      {/* Bottom tagline */}
      <Animated.View style={[styles.bottom, bottomStyle]}>
        <View style={styles.dividerLine} />
        <Text style={styles.bottomText}>Powered by AI</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerGroup: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 1.5,
    borderColor: colors.accent.primary,
  },
  logoWrap: {
    marginBottom: 24,
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  logoBox: {
    width: 72,
    height: 72,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoLetter: {
    fontFamily: fonts.logo.regular,
    fontSize: 36,
    color: '#FFFFFF',
  },
  brandBlock: {
    alignItems: 'center',
    gap: 4,
  },
  brandName: {
    fontFamily: fonts.logo.regular,
    fontSize: 30,
    color: colors.text.primary,
    letterSpacing: 1.5,
  },
  brandSub: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 13,
    color: colors.text.tertiary,
    letterSpacing: 0.8,
  },
  bottom: {
    position: 'absolute',
    bottom: 60,
    alignItems: 'center',
    gap: 10,
  },
  dividerLine: {
    width: 24,
    height: 1,
    backgroundColor: colors.text.tertiary,
    opacity: 0.3,
  },
  bottomText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 11,
    color: colors.text.tertiary,
    letterSpacing: 1,
    opacity: 0.6,
  },
});
