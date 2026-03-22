// app/onboarding/auth-choice.tsx — Login / Register choice (Mobbin-inspired)
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Animated, {
  useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming, Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sparkle, ArrowRight } from '../../icons';
import { ZebaLogoMark } from '../../icons/ZebaLogo';
import * as Haptics from 'expo-haptics';
import { colors } from '../../theme/colors';
import { typography, fonts } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { setHasSeenOnboarding } from '../../services/storage';
import { useStore } from '../../store/useStore';

export default function AuthChoiceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setHasCompletedOnboarding } = useStore();

  const heroOpacity = useSharedValue(0);
  const heroY = useSharedValue(20);
  const card1Y = useSharedValue(30);
  const card2Y = useSharedValue(30);
  const card1Op = useSharedValue(0);
  const card2Op = useSharedValue(0);
  const disclaimerOp = useSharedValue(0);

  useEffect(() => {
    heroOpacity.value = withDelay(150, withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) }));
    heroY.value = withDelay(150, withSpring(0, { damping: 20, stiffness: 100 }));
    card1Y.value = withDelay(400, withSpring(0, { damping: 18, stiffness: 100 }));
    card1Op.value = withDelay(400, withTiming(1, { duration: 500 }));
    card2Y.value = withDelay(550, withSpring(0, { damping: 18, stiffness: 100 }));
    card2Op.value = withDelay(550, withTiming(1, { duration: 500 }));
    disclaimerOp.value = withDelay(700, withTiming(1, { duration: 500 }));
  }, []);

  const heroStyle = useAnimatedStyle(() => ({
    opacity: heroOpacity.value,
    transform: [{ translateY: heroY.value }],
  }));
  const card1Style = useAnimatedStyle(() => ({
    opacity: card1Op.value, transform: [{ translateY: card1Y.value }],
  }));
  const card2Style = useAnimatedStyle(() => ({
    opacity: card2Op.value, transform: [{ translateY: card2Y.value }],
  }));
  const disclaimerStyle = useAnimatedStyle(() => ({ opacity: disclaimerOp.value }));

  const markSeenAndGo = (path: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setHasSeenOnboarding();
    setHasCompletedOnboarding(true);
    router.navigate(path as any);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom + 24 }]}>
      <LinearGradient
        colors={[colors.bg.primary, '#F3EDE4', colors.bg.secondary]}
        style={StyleSheet.absoluteFillObject}
        locations={[0, 0.5, 1]}
      />

      {/* Hero */}
      <Animated.View style={[styles.hero, heroStyle]}>
        <ZebaLogoMark size={72} />
        <Text style={styles.heroTitle}>You're almost in</Text>
        <Text style={styles.heroSub}>
          Create a free account to save your looks,{'\n'}unlock AI styling, and build your wardrobe.
        </Text>
      </Animated.View>

      {/* Cards */}
      <View style={styles.cards}>
        {/* Create Account */}
        <Animated.View style={card1Style}>
          <Pressable
            style={styles.primaryCard}
            onPress={() => markSeenAndGo('/auth/register')}
            accessibilityLabel="Create Free Account"
            accessibilityRole="button"
          >
            <LinearGradient
              colors={[colors.accent.gradient1, colors.accent.gradient2]}
              style={styles.primaryGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <View style={styles.cardIconWrap}>
                <Sparkle size={20} color={colors.text.inverse} weight="fill" />
              </View>
              <View style={styles.cardTextWrap}>
                <Text style={styles.primaryLabel}>Create Free Account</Text>
                <Text style={styles.primarySub}>Save looks, wardrobe & styling</Text>
              </View>
              <ArrowRight size={18} color={colors.text.inverse} weight="bold" />
            </LinearGradient>
          </Pressable>
        </Animated.View>

        {/* Login */}
        <Animated.View style={card2Style}>
          <Pressable
            style={styles.secondaryCard}
            onPress={() => markSeenAndGo('/auth/login')}
            accessibilityLabel="Sign in to existing account"
            accessibilityRole="button"
          >
            <View style={styles.cardTextWrap}>
              <Text style={styles.secondaryLabel}>I Have an Account</Text>
              <Text style={styles.secondarySub}>Sign in to continue</Text>
            </View>
            <ArrowRight size={18} color={colors.accent.primary} weight="bold" />
          </Pressable>
        </Animated.View>
      </View>

      <Animated.View style={[styles.disclaimer, disclaimerStyle]}>
        <Text style={styles.disclaimerText}>
          By continuing you agree to our{'\n'}Terms of Service and Privacy Policy.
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
  hero: { alignItems: 'center', marginBottom: 44 },
  heroTitle: {
    fontFamily: fonts.serif.semiBold,
    fontSize: 28,
    lineHeight: 34,
    color: colors.text.primary,
    marginTop: 20,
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
  primaryCard: {
    borderRadius: radius.xl,
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 8,
  },
  primaryGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 22,
    paddingHorizontal: 20,
    gap: 14,
    borderRadius: radius.xl,
  },
  cardIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTextWrap: { flex: 1 },
  primaryLabel: {
    fontFamily: fonts.sans.semiBold,
    fontSize: 16,
    color: colors.text.inverse,
    letterSpacing: 0.1,
  },
  primarySub: {
    fontFamily: fonts.sans.regular,
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 3,
  },
  secondaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 22,
    paddingHorizontal: 20,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.card.border,
    backgroundColor: colors.card.bg,
  },
  secondaryLabel: {
    fontFamily: fonts.sans.semiBold,
    fontSize: 16,
    color: colors.text.primary,
    letterSpacing: 0.1,
  },
  secondarySub: {
    fontFamily: fonts.sans.regular,
    fontSize: 13,
    color: colors.text.tertiary,
    marginTop: 3,
  },
  disclaimer: { alignItems: 'center', marginTop: 28 },
  disclaimerText: {
    fontFamily: fonts.sans.regular,
    fontSize: 11,
    color: colors.text.tertiary,
    textAlign: 'center',
    lineHeight: 18,
    letterSpacing: 0.2,
  },
});
