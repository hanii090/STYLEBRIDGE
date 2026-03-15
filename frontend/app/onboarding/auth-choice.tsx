// app/onboarding/auth-choice.tsx — Login / Register / Guest choice
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Animated, {
  useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sparkle, Lock } from '../../icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { setHasSeenOnboarding } from '../../services/storage';
import { useStore } from '../../store/useStore';

export default function AuthChoiceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setHasCompletedOnboarding } = useStore();

  const heroOpacity = useSharedValue(0);
  const card1Y = useSharedValue(30);
  const card2Y = useSharedValue(30);
  const card1Op = useSharedValue(0);
  const card2Op = useSharedValue(0);
  const disclaimerOp = useSharedValue(0);

  useEffect(() => {
    heroOpacity.value = withTiming(1, { duration: 700 });
    card1Y.value = withDelay(350, withSpring(0, { damping: 18, stiffness: 120, mass: 0.8 }));
    card1Op.value = withDelay(350, withTiming(1, { duration: 500 }));
    card2Y.value = withDelay(500, withSpring(0, { damping: 18, stiffness: 120, mass: 0.8 }));
    card2Op.value = withDelay(500, withTiming(1, { duration: 500 }));
    disclaimerOp.value = withDelay(650, withTiming(1, { duration: 500 }));
  }, []);

  const heroStyle = useAnimatedStyle(() => ({ opacity: heroOpacity.value }));
  const card1Style = useAnimatedStyle(() => ({
    opacity: card1Op.value, transform: [{ translateY: card1Y.value }],
  }));
  const card2Style = useAnimatedStyle(() => ({
    opacity: card2Op.value, transform: [{ translateY: card2Y.value }],
  }));
  const disclaimerStyle = useAnimatedStyle(() => ({ opacity: disclaimerOp.value }));

  const markSeenAndGo = (path: string) => {
    setHasSeenOnboarding();
    setHasCompletedOnboarding(true);
    // navigate() bubbles across navigator boundaries; replace() does not
    router.navigate(path as any);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom + 24 }]}>
      {/* Hero */}
      <Animated.View style={[styles.hero, heroStyle]}>
        <LinearGradient
          colors={[colors.accent.gradient1, colors.accent.gradient2]}
          style={styles.logoMark}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Text style={styles.logoText}>SB</Text>
        </LinearGradient>
        <Text style={styles.heroTitle}>Almost there!</Text>
        <Text style={styles.heroSub}>
          Create a free account to save your AI try-on looks and unlock unlimited styling.
        </Text>
      </Animated.View>

      {/* Cards */}
      <View style={styles.cards}>
        {/* Create Account */}
        <Animated.View style={card1Style}>
          <Pressable
            style={styles.primaryCard}
            onPress={() => markSeenAndGo('/auth/register')}
          >
            <LinearGradient
              colors={[colors.accent.gradient1, colors.accent.gradient2]}
              style={styles.primaryGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <View style={styles.primaryIcon}><Sparkle size={22} color={colors.text.inverse} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.primaryLabel}>Create Free Account</Text>
                <Text style={styles.primarySub}>Save looks, wardrobe & more</Text>
              </View>
              <Text style={styles.arrow}>→</Text>
            </LinearGradient>
          </Pressable>
        </Animated.View>

        {/* Login */}
        <Animated.View style={card2Style}>
          <Pressable
            style={styles.secondaryCard}
            onPress={() => markSeenAndGo('/auth/login')}
          >
            <View style={styles.secondaryIcon}><Lock size={22} color={colors.accent.primary} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.secondaryLabel}>I Have an Account</Text>
              <Text style={styles.secondarySub}>Sign in to continue</Text>
            </View>
            <Text style={[styles.arrow, { color: colors.accent.primary }]}>→</Text>
          </Pressable>
        </Animated.View>

      </View>

      {/* Continue as Guest */}
      <Animated.View style={[styles.guestRow, disclaimerStyle]}>
        <Pressable
          style={styles.guestBtn}
          onPress={() => markSeenAndGo('/(tabs)')}
        >
          <Text style={styles.guestText}>Continue as Guest</Text>
        </Pressable>
      </Animated.View>

      <Animated.View style={[styles.disclaimer, disclaimerStyle]}>
        <Text style={styles.disclaimerText}>
          By continuing you agree to our Terms of Service and Privacy Policy.
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  hero: { alignItems: 'center', marginBottom: 40 },
  logoMark: {
    width: 72,
    height: 72,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  logoText: { fontSize: 30, fontFamily: 'DMSans_700Bold', color: colors.text.inverse },
  heroTitle: {
    ...typography.displaySmall,
    color: colors.text.primary,
    marginBottom: 12,
    textAlign: 'center',
  },
  heroSub: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 8,
  },
  cards: { gap: 12, marginBottom: 16 },
  primaryCard: { borderRadius: radius.xl, overflow: 'hidden' },
  primaryGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 20,
    gap: 14,
    borderRadius: radius.xl,
  },
  primaryIcon: { width: 28, alignItems: 'center' as const },
  primaryLabel: { ...typography.headlineSmall, color: colors.text.inverse },
  primarySub: { ...typography.bodySmall, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  arrow: { fontSize: 20, color: colors.text.inverse, fontFamily: 'DMSans_700Bold' },
  secondaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 20,
    paddingHorizontal: 20,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.card.border,
    backgroundColor: colors.bg.secondary,
  },
  secondaryIcon: { width: 28, alignItems: 'center' as const },
  secondaryLabel: { ...typography.headlineSmall, color: colors.text.primary },
  secondarySub: { ...typography.bodySmall, color: colors.text.tertiary, marginTop: 2 },
  guestRow: { alignItems: 'center', marginTop: 8 },
  guestBtn: { paddingVertical: 12, paddingHorizontal: 24 },
  guestText: {
    ...typography.bodyMedium,
    color: colors.accent.primary,
    fontFamily: 'DMSans_600SemiBold',
    textDecorationLine: 'underline',
  },
  disclaimer: { alignItems: 'center', marginTop: 16 },
  disclaimerText: {
    ...typography.labelSmall,
    color: colors.text.tertiary,
    textAlign: 'center',
    lineHeight: 18,
  },
});
