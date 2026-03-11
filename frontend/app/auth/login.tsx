// app/auth/login.tsx - Login screen
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp, FadeIn, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { EnvelopeSimple, LockSimple, ArrowRight, Eye, EyeSlash, StyleBridgeLogo } from '../../icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { GlassButton, GlassInput } from '../../components/ui';
import { login, getMe } from '../../services/api';
import { setHasSeenOnboarding } from '../../services/storage';
import { useStore } from '../../store/useStore';
import { useFormStore, loginSchema } from '../../store/useFormStore';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setCurrentUser, setHasCompletedOnboarding } = useStore();
  const { fields, setField, validateAll, validateField, resetForm, setSubmitting, isSubmitting } = useFormStore();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    resetForm({ email: '', password: '' });
  }, []);

  const emailValue = fields.email?.value ?? '';
  const passwordValue = fields.password?.value ?? '';
  const emailError = fields.email?.touched ? fields.email?.error : null;
  const passwordError = fields.password?.touched ? fields.password?.error : null;

  const handleLogin = async () => {
    const valid = validateAll(loginSchema);
    if (!valid) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSubmitting(true);
    setServerError(null);
    try {
      const res = await login({ email: emailValue.trim(), password: passwordValue });
      setCurrentUser(res.user);
      setHasSeenOnboarding();
      setHasCompletedOnboarding(true);
      router.replace('/(tabs)');
    } catch (err: any) {
      const msg = err?.response?.data?.detail || 'Invalid email or password.';
      setServerError(msg);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <LinearGradient
        colors={[colors.bg.primary, colors.bg.secondary, colors.accent.muted]}
        style={StyleSheet.absoluteFill}
        locations={[0, 0.6, 1]}
      />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Brand logo */}
        <Animated.View entering={FadeInDown.delay(50).duration(380).easing(Easing.out(Easing.cubic))} style={styles.logoContainer}>
          <StyleBridgeLogo size={64} color={colors.accent.primary} />
          <Text style={styles.brandName}>STYLEBRIDGE</Text>
          <Text style={styles.tagline}>Your AI fashion translator</Text>
        </Animated.View>

        {/* Form card */}
        <Animated.View entering={FadeInDown.delay(160).duration(380).easing(Easing.out(Easing.cubic))} style={styles.form}>
          <Text style={styles.formTitle}>Welcome back</Text>

          {serverError && (
            <Animated.View entering={FadeIn.duration(250)} style={styles.serverError}>
              <Text style={styles.serverErrorText}>{serverError}</Text>
            </Animated.View>
          )}

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <GlassInput
              value={emailValue}
              onChangeText={(v) => { setField('email', v); }}
              onBlur={() => validateField('email', loginSchema.email)}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              leftIcon={<EnvelopeSimple size={18} color={emailError ? colors.semantic.error : colors.text.tertiary} />}
            />
            {emailError && (
              <Animated.Text entering={FadeIn.duration(200)} style={styles.fieldError}>
                {emailError}
              </Animated.Text>
            )}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <GlassInput
              value={passwordValue}
              onChangeText={(v) => { setField('password', v); }}
              onBlur={() => validateField('password', loginSchema.password)}
              placeholder="••••••••"
              secureTextEntry={!showPassword}
              leftIcon={<LockSimple size={18} color={passwordError ? colors.semantic.error : colors.text.tertiary} />}
              rightIcon={
                <Pressable onPress={() => setShowPassword((p) => !p)}>
                  {showPassword
                    ? <EyeSlash size={18} color={colors.text.tertiary} />
                    : <Eye size={18} color={colors.text.tertiary} />}
                </Pressable>
              }
            />
            {passwordError && (
              <Animated.Text entering={FadeIn.duration(200)} style={styles.fieldError}>
                {passwordError}
              </Animated.Text>
            )}
          </View>

          <GlassButton
            title={isSubmitting ? 'Signing in...' : 'Sign In'}
            onPress={handleLogin}
            variant="primary"
            disabled={isSubmitting}
            icon={!isSubmitting ? <ArrowRight size={18} color="#FFF" weight="bold" /> : undefined}
            style={styles.submitBtn}
          />
        </Animated.View>

        {/* Register link */}
        <Animated.View entering={FadeInUp.delay(300).duration(320).easing(Easing.out(Easing.cubic))} style={styles.footer}>
          <Text style={styles.footerText}>Don't have an account?</Text>
          <Pressable
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/auth/register'); }}
          >
            <Text style={styles.footerLink}> Create one</Text>
          </Pressable>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(400).duration(320).easing(Easing.out(Easing.cubic))} style={styles.skipContainer}>
          <Pressable
            onPress={() => { setHasCompletedOnboarding(true); router.replace('/(tabs)'); }}
          >
            <Text style={styles.skipText}>Continue as guest</Text>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.primary },
  content: { paddingHorizontal: 24 },
  logoContainer: { alignItems: 'center', marginBottom: 44 },
  brandName: {
    ...typography.labelMedium,
    color: colors.text.secondary,
    letterSpacing: 5,
    marginTop: 14,
  },
  tagline: { ...typography.bodySmall, color: colors.text.tertiary, marginTop: 6 },
  form: {
    backgroundColor: colors.glass.bg,
    borderRadius: radius['2xl'],
    padding: 24,
    borderWidth: 1,
    borderColor: colors.glass.border,
    shadowColor: colors.text.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 6,
  },
  formTitle: { ...typography.headlineLarge, color: colors.text.primary, marginBottom: 20 },
  serverError: {
    backgroundColor: colors.semantic.error + '18',
    borderRadius: radius.md,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.semantic.error + '30',
  },
  serverErrorText: { ...typography.bodySmall, color: colors.semantic.error },
  field: { marginBottom: 4 },
  label: { ...typography.labelMedium, color: colors.text.secondary, marginBottom: 8 },
  fieldError: {
    ...typography.caption,
    color: colors.semantic.error,
    marginTop: 5,
    marginBottom: 12,
    paddingLeft: 4,
  },
  submitBtn: { marginTop: 16 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 28 },
  footerText: { ...typography.bodyMedium, color: colors.text.secondary },
  footerLink: { ...typography.bodyMedium, color: colors.accent.primary, fontWeight: '600' },
  skipContainer: { alignItems: 'center', marginTop: 16 },
  skipText: { ...typography.bodySmall, color: colors.text.tertiary, textDecorationLine: 'underline' },
});
