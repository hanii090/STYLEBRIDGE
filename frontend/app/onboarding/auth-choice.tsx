// app/onboarding/auth-choice.tsx — Light auth entry (Doji-inspired)
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Animated, {
  useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming, Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight } from '../../icons';
import { ZebaLogoMark } from '../../icons/ZebaLogo';
import * as Haptics from 'expo-haptics';
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { setHasSeenOnboarding } from '../../services/storage';
import { useStore } from '../../store/useStore';

export default function AuthChoiceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setHasCompletedOnboarding } = useStore();

  const heroOpacity = useSharedValue(0);
  const heroY = useSharedValue(20);
  const btn1Y = useSharedValue(24);
  const btn2Y = useSharedValue(24);
  const btn1Op = useSharedValue(0);
  const btn2Op = useSharedValue(0);
  const footerOp = useSharedValue(0);

  useEffect(() => {
    heroOpacity.value = withDelay(100, withTiming(1, { duration: 550, easing: Easing.out(Easing.cubic) }));
    heroY.value = withDelay(100, withSpring(0, { damping: 22, stiffness: 100 }));
    btn1Y.value = withDelay(360, withSpring(0, { damping: 20, stiffness: 100 }));
    btn1Op.value = withDelay(360, withTiming(1, { duration: 420 }));
    btn2Y.value = withDelay(460, withSpring(0, { damping: 20, stiffness: 100 }));
    btn2Op.value = withDelay(460, withTiming(1, { duration: 420 }));
    footerOp.value = withDelay(580, withTiming(1, { duration: 420 }));
  }, []);

  const heroStyle = useAnimatedStyle(() => ({
    opacity: heroOpacity.value,
    transform: [{ translateY: heroY.value }],
  }));
  const btn1Style = useAnimatedStyle(() => ({
    opacity: btn1Op.value, transform: [{ translateY: btn1Y.value }],
  }));
  const btn2Style = useAnimatedStyle(() => ({
    opacity: btn2Op.value, transform: [{ translateY: btn2Y.value }],
  }));
  const footerStyle = useAnimatedStyle(() => ({ opacity: footerOp.value }));

  const markSeenAndGo = (path: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setHasSeenOnboarding();
    setHasCompletedOnboarding(true);
    router.navigate(path as any);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom + 32 }]}>

      {/* Hero */}
      <Animated.View style={[styles.hero, heroStyle]}>
        <ZebaLogoMark size={60} />

        <Text style={styles.heroTitle}>Your style{'\n'}awaits.</Text>

        <Text style={styles.heroSub}>
          Save looks, unlock AI styling,{'\n'}and build your wardrobe.
        </Text>
      </Animated.View>

      {/* Buttons */}
      <View style={styles.buttons}>
        {/* Primary: Create Account */}
        <Animated.View style={btn1Style}>
          <Pressable
            onPress={() => markSeenAndGo('/auth/register')}
            accessibilityLabel="Create Free Account"
            accessibilityRole="button"
            style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
          >
            <LinearGradient
              colors={[colors.accent.gradient1, colors.accent.gradient2]}
              style={styles.primaryGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.primaryLabel}>Create Free Account</Text>
              <ArrowRight size={17} color="#FFFFFF" weight="bold" />
            </LinearGradient>
          </Pressable>
        </Animated.View>

        {/* Secondary: Sign In */}
        <Animated.View style={btn2Style}>
          <Pressable
            onPress={() => markSeenAndGo('/auth/login')}
            accessibilityLabel="Sign in to existing account"
            accessibilityRole="button"
            style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
          >
            <Text style={styles.secondaryLabel}>I Already Have an Account</Text>
          </Pressable>
        </Animated.View>
      </View>

      {/* Footer disclaimer */}
      <Animated.View style={[styles.footer, footerStyle]}>
        <Text style={styles.footerText}>
          By continuing you agree to our{' '}
          <Text style={styles.footerLink}>Terms</Text>
          {' '}and{' '}
          <Text style={styles.footerLink}>Privacy Policy</Text>.
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF8F5',
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  hero: {
    alignItems: 'center',
    marginBottom: 52,
  },
  heroTitle: {
    fontFamily: fonts.serif.semiBold,
    fontSize: 36,
    lineHeight: 42,
    color: colors.text.primary,
    marginTop: 24,
    marginBottom: 12,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  heroSub: {
    fontFamily: fonts.sans.regular,
    fontSize: 15,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 23,
  },
  buttons: {
    gap: 12,
    marginBottom: 20,
  },
  primaryBtn: {
    borderRadius: radius.xl,
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 8,
  },
  primaryGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 24,
    gap: 10,
    borderRadius: radius.xl,
  },
  primaryLabel: {
    fontFamily: fonts.sans.semiBold,
    fontSize: 16,
    color: '#FFFFFF',
    letterSpacing: 0.1,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 17,
    paddingHorizontal: 24,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.neutral.sand,
    backgroundColor: 'transparent',
  },
  secondaryLabel: {
    fontFamily: fonts.sans.medium,
    fontSize: 15,
    color: colors.text.primary,
    letterSpacing: 0.1,
  },
  pressed: {
    opacity: 0.80,
  },
  footer: {
    alignItems: 'center',
    marginTop: 12,
  },
  footerText: {
    fontFamily: fonts.sans.regular,
    fontSize: 11,
    color: colors.text.tertiary,
    textAlign: 'center',
    lineHeight: 18,
    letterSpacing: 0.2,
  },
  footerLink: {
    color: colors.accent.primary,
  },
});
