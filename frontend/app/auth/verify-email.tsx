// app/auth/verify-email.tsx — Email verification confirmation screen
import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Animated, { FadeInDown, FadeInUp, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { EnvelopeSimple, ArrowRight } from '../../icons';
import { JhalakLogoMark } from '../../icons/JhalakLogo';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';

export default function VerifyEmailScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email?: string }>();

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[colors.bg.primary, colors.bg.secondary, colors.accent.muted]}
        style={StyleSheet.absoluteFill}
        locations={[0, 0.6, 1]}
      />

      <View style={[styles.content, { paddingTop: insets.top + 60, paddingBottom: insets.bottom + 40 }]}>
        <Animated.View
          entering={FadeInDown.delay(100).duration(600).easing(Easing.out(Easing.cubic))}
          style={styles.iconWrap}
        >
          <View style={styles.iconCircle}>
            <EnvelopeSimple size={48} color={colors.accent.primary} />
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(300).duration(600).easing(Easing.out(Easing.cubic))}
          style={styles.textBlock}
        >
          <Text style={styles.title}>Check your email</Text>
          <Text style={styles.subtitle}>
            We've sent a confirmation link to
          </Text>
          {email ? (
            <Text style={styles.emailText}>{email}</Text>
          ) : null}
          <Text style={styles.instructions}>
            Please click the link in the email to verify your account. Once confirmed, you can sign in.
          </Text>
        </Animated.View>

        <Animated.View
          entering={FadeInUp.delay(500).duration(600).easing(Easing.out(Easing.cubic))}
          style={styles.actions}
        >
          <Pressable
            style={styles.loginBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.replace('/auth/login');
            }}
          >
            <LinearGradient
              colors={[colors.accent.gradient1, colors.accent.gradient2]}
              style={styles.loginGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.loginText}>Go to Sign In</Text>
              <ArrowRight size={18} color={colors.text.inverse} weight="bold" />
            </LinearGradient>
          </Pressable>

          <Text style={styles.hint}>
            Didn't receive the email? Check your spam folder or try registering again.
          </Text>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  content: {
    flex: 1,
    paddingHorizontal: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconWrap: {
    marginBottom: 32,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.accent.muted,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  textBlock: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    ...typography.displaySmall,
    color: colors.text.primary,
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  emailText: {
    ...typography.headlineSmall,
    color: colors.accent.primary,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  instructions: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 16,
  },
  actions: {
    width: '100%',
    alignItems: 'center',
    gap: 16,
  },
  loginBtn: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  loginGrad: {
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 16,
  },
  loginText: {
    ...typography.labelLarge,
    color: colors.text.inverse,
    fontSize: 16,
  },
  hint: {
    ...typography.caption,
    color: colors.text.tertiary,
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 18,
  },
});
