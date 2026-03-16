// app/index.tsx - Splash screen with Zeba branding + Meghan font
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
import { typography, fonts } from '../theme/typography';
import { getHasSeenOnboarding } from '../services/storage';
import { getMe } from '../services/api';
import { supabase } from '../services/supabase';
import { useStore } from '../store/useStore';

export default function SplashScreen() {
  const router = useRouter();
  const { setCurrentUser } = useStore();

  const logoScale = useSharedValue(0.8);
  const logoOpacity = useSharedValue(0);
  const glowOpacity = useSharedValue(0);
  const textOpacity = useSharedValue(0);
  const textTranslateY = useSharedValue(12);

  const logoAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
    opacity: logoOpacity.value,
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const textAnimatedStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textTranslateY.value }],
  }));

  useEffect(() => {
    // Staggered spring entrance
    logoOpacity.value = withTiming(1, { duration: 600 });
    logoScale.value = withSequence(
      withSpring(1.05, { damping: 12, stiffness: 120 }),
      withSpring(1, { damping: 14, stiffness: 100 })
    );
    glowOpacity.value = withDelay(400, withTiming(0.6, { duration: 800 }));
    textOpacity.value = withDelay(500, withTiming(1, { duration: 600 }));
    textTranslateY.value = withDelay(500, withSpring(0, { damping: 16, stiffness: 120 }));

    const decide = async () => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const hasSeenOnboarding = getHasSeenOnboarding();

      if (!hasSeenOnboarding) {
        router.replace('/onboarding' as any);
        return;
      }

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
          // Session expired/invalid — fall through to login
        }
      }

      router.replace('/auth/login' as any);
    };

    const timer = setTimeout(decide, 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      {/* Glow behind logo */}
      <Animated.View style={[styles.glow, glowStyle]} />

      {/* Logo mark */}
      <Animated.View style={[styles.logoContainer, logoAnimatedStyle]}>
        <LinearGradient
          colors={[colors.accent.gradient1, colors.accent.gradient2]}
          style={styles.logoInner}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Text style={styles.logoText}>Z</Text>
        </LinearGradient>
      </Animated.View>
      
      {/* Brand name in Meghan font */}
      <Animated.View style={[styles.textContainer, textAnimatedStyle]}>
        <Text style={styles.brandName}>Zeba</Text>
        <Text style={styles.tagline}>AI-powered virtual try-on</Text>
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
  glow: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: colors.accent.primary,
    opacity: 0.08,
  },
  logoContainer: {
    marginBottom: 20,
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 12,
  },
  logoInner: {
    width: 90,
    height: 90,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    fontFamily: fonts.logo.regular,
    fontSize: 42,
    color: colors.text.inverse,
  },
  textContainer: {
    alignItems: 'center',
  },
  brandName: {
    fontFamily: fonts.logo.regular,
    fontSize: 34,
    color: colors.accent.primary,
    letterSpacing: 1,
    textAlign: 'center',
  },
  tagline: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
    marginTop: 8,
    textAlign: 'center',
  },
});
