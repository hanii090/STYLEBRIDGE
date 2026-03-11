// app/onboarding/auth-choice.tsx — Login / Register / Guest choice
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Animated, {
  useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
  const card1Y = useSharedValue(40);
  const card2Y = useSharedValue(40);
  const card3Y = useSharedValue(40);
  const card1Op = useSharedValue(0);
  const card2Op = useSharedValue(0);
  const card3Op = useSharedValue(0);

  useEffect(() => {
    heroOpacity.value = withTiming(1, { duration: 500 });
    card1Y.value = withDelay(200, withSpring(0, { damping: 14 }));
    card1Op.value = withDelay(200, withTiming(1, { duration: 400 }));
    card2Y.value = withDelay(350, withSpring(0, { damping: 14 }));
    card2Op.value = withDelay(350, withTiming(1, { duration: 400 }));
    card3Y.value = withDelay(500, withSpring(0, { damping: 14 }));
    card3Op.value = withDelay(500, withTiming(1, { duration: 400 }));
  }, []);

  const heroStyle = useAnimatedStyle(() => ({ opacity: heroOpacity.value }));
  const card1Style = useAnimatedStyle(() => ({
    opacity: card1Op.value, transform: [{ translateY: card1Y.value }],
  }));
  const card2Style = useAnimatedStyle(() => ({
    opacity: card2Op.value, transform: [{ translateY: card2Y.value }],
  }));
  const card3Style = useAnimatedStyle(() => ({
    opacity: card3Op.value, transform: [{ translateY: card3Y.value }],
  }));

  const markSeenAndGo = (path: string) => {
    setHasSeenOnboarding();
    setHasCompletedOnboarding(true);
    router.replace(path as any);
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
          Create a free account to save outfits, track your wardrobe and get personalised recommendations.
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
              <Text style={styles.primaryIcon}>✨</Text>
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
            <Text style={styles.secondaryIcon}>🔑</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.secondaryLabel}>I Have an Account</Text>
              <Text style={styles.secondarySub}>Sign in to continue</Text>
            </View>
            <Text style={[styles.arrow, { color: colors.accent.primary }]}>→</Text>
          </Pressable>
        </Animated.View>

        {/* Guest */}
        <Animated.View style={card3Style}>
          <Pressable
            style={styles.guestBtn}
            onPress={() => markSeenAndGo('/(tabs)')}
          >
            <Text style={styles.guestText}>Continue as Guest</Text>
            <Text style={styles.guestSub}>Limited features, no account needed</Text>
          </Pressable>
        </Animated.View>
      </View>

      <Animated.View style={[styles.disclaimer, card3Style]}>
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
  logoText: { fontSize: 30, fontWeight: '700', color: '#FFF' },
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
  primaryIcon: { fontSize: 24 },
  primaryLabel: { ...typography.headlineSmall, color: '#FFF' },
  primarySub: { ...typography.bodySmall, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  arrow: { fontSize: 20, color: '#FFF', fontWeight: '700' },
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
  secondaryIcon: { fontSize: 24 },
  secondaryLabel: { ...typography.headlineSmall, color: colors.text.primary },
  secondarySub: { ...typography.bodySmall, color: colors.text.tertiary, marginTop: 2 },
  guestBtn: {
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.neutral.sand,
    borderStyle: 'dashed',
  },
  guestText: { ...typography.labelMedium, color: colors.text.secondary },
  guestSub: { ...typography.bodySmall, color: colors.text.tertiary, marginTop: 4 },
  disclaimer: { alignItems: 'center', marginTop: 8 },
  disclaimerText: {
    ...typography.labelSmall,
    color: colors.text.tertiary,
    textAlign: 'center',
    lineHeight: 18,
  },
});
