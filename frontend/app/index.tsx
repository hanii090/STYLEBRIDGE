// app/index.tsx - Splash screen with MMKV-based routing
import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { getHasSeenOnboarding, getAuthToken } from '../services/storage';
import { getMe } from '../services/api';
import { useStore } from '../store/useStore';

export default function SplashScreen() {
  const router = useRouter();
  const { setCurrentUser } = useStore();

  const logoScale = useSharedValue(0.9);
  const logoOpacity = useSharedValue(0);
  const textOpacity = useSharedValue(0);

  const logoAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
    opacity: logoOpacity.value,
  }));

  const textAnimatedStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
  }));

  useEffect(() => {
    logoScale.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) });
    logoOpacity.value = withTiming(1, { duration: 600 });
    textOpacity.value = withDelay(400, withTiming(1, { duration: 400 }));

    const decide = async () => {
      const hasSeenOnboarding = getHasSeenOnboarding();
      const token = getAuthToken();

      if (!hasSeenOnboarding) {
        router.replace('/onboarding' as any);
        return;
      }

      if (token) {
        try {
          const res = await getMe();
          if (res.user) {
            setCurrentUser(res.user);
            router.replace('/(tabs)');
            return;
          }
        } catch {
          // Token expired/invalid — fall through to auth-choice
        }
      }

      router.replace('/onboarding/auth-choice' as any);
    };

    const timer = setTimeout(decide, 1800);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      {/* Decorative circles */}
      <View style={[styles.circle, styles.circle1]} />
      <View style={[styles.circle, styles.circle2]} />
      
      {/* Logo */}
      <Animated.View style={[styles.logoContainer, logoAnimatedStyle]}>
        <View style={styles.logoInner}>
          <Text style={styles.logoText}>SB</Text>
        </View>
      </Animated.View>
      
      {/* Brand name */}
      <Animated.View style={textAnimatedStyle}>
        <Text style={styles.brandName}>STYLE BRIDGE</Text>
        <Text style={styles.tagline}>Where cultures meet, style translates.</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  circle: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: colors.neutral.sand,
    opacity: 0.3,
  },
  circle1: {
    width: 300,
    height: 300,
    top: -50,
    right: -100,
  },
  circle2: {
    width: 200,
    height: 200,
    bottom: 100,
    left: -80,
  },
  logoContainer: {
    marginBottom: 24,
  },
  logoInner: {
    width: 90,
    height: 90,
    borderRadius: 24,
    backgroundColor: colors.accent.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    ...typography.displayLarge,
    fontSize: 36,
    color: colors.text.inverse,
    fontWeight: '700',
  },
  brandName: {
    ...typography.labelMedium,
    color: colors.text.secondary,
    letterSpacing: 4,
    textAlign: 'center',
  },
  tagline: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
    marginTop: 8,
    textAlign: 'center',
  },
});
