// app/auth/register.tsx - Registration screen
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
import Animated, { FadeInDown, FadeInUp, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { EnvelopeSimple, LockSimple, ArrowRight, User, Eye, EyeSlash, ArrowLeft } from '../../icons';
import { ZebaLogoMark } from '../../icons/ZebaLogo';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { GlassButton, GlassInput } from '../../components/ui';
import { register } from '../../services/api';
import { setHasSeenOnboarding } from '../../services/storage';
import { useStore } from '../../store/useStore';
import { useFormStore, registerSchema } from '../../store/useFormStore';

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setCurrentUser, setHasCompletedOnboarding } = useStore();
  const { fields, setField, validateAll, validateField, resetForm, setSubmitting, isSubmitting } = useFormStore();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    resetForm({ name: '', email: '', password: '' });
  }, []);

  const nameValue = fields.name?.value ?? '';
  const emailValue = fields.email?.value ?? '';
  const passwordValue = fields.password?.value ?? '';
  const nameError = fields.name?.touched ? fields.name?.error : null;
  const emailError = fields.email?.touched ? fields.email?.error : null;
  const passwordError = fields.password?.touched ? fields.password?.error : null;

  const handleRegister = async () => {
    const valid = validateAll(registerSchema);
    if (!valid) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSubmitting(true);
    setServerError(null);
    try {
      const res = await register({ name: nameValue.trim(), email: emailValue.trim(), password: passwordValue });
      if (res.requires_confirmation) {
        // Email confirmation required — navigate to verify screen
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.replace({ pathname: '/auth/verify-email', params: { email: emailValue.trim() } } as any);
      } else if (res.token && res.user) {
        // Legacy flow (fallback if Supabase Auth not configured)
        setCurrentUser(res.user);
        setHasSeenOnboarding();
        setHasCompletedOnboarding(true);
        router.replace('/(tabs)');
      }
    } catch (err: any) {
      const msg = err?.message || 'Registration failed. Please try again.';
      setServerError(msg);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <LinearGradient
        colors={[colors.bg.primary, '#F3EDE4', colors.bg.secondary]}
        style={StyleSheet.absoluteFill}
        locations={[0, 0.5, 1]}
      />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.delay(80).duration(600).easing(Easing.out(Easing.cubic))} style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft size={20} color={colors.accent.primary} />
            <Text style={styles.backText}>Back</Text>
          </Pressable>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(180).duration(600).easing(Easing.out(Easing.cubic))} style={styles.logoContainer}>
          <ZebaLogoMark size={52} />
          <Text style={styles.brandName}>Create your account</Text>
          <Text style={styles.tagline}>Join thousands of style explorers</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300).duration(600).easing(Easing.out(Easing.cubic))} style={styles.form}>
          {serverError && (
            <Animated.View entering={FadeInDown.duration(250)} style={styles.serverError}>
              <Text style={styles.serverErrorText}>{serverError}</Text>
            </Animated.View>
          )}

          <View style={styles.field}>
            <Text style={styles.label}>Full Name</Text>
            <GlassInput
              value={nameValue}
              onChangeText={(v) => setField('name', v)}
              onBlur={() => validateField('name', registerSchema.name)}
              placeholder="Your name"
              autoCapitalize="words"
              autoComplete="name"
              leftIcon={<User size={18} color={nameError ? colors.semantic.error : colors.text.tertiary} />}
            />
            {nameError && (
              <Animated.Text entering={FadeInDown.duration(200)} style={styles.fieldError}>{nameError}</Animated.Text>
            )}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <GlassInput
              value={emailValue}
              onChangeText={(v) => setField('email', v)}
              onBlur={() => validateField('email', registerSchema.email)}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              leftIcon={<EnvelopeSimple size={18} color={emailError ? colors.semantic.error : colors.text.tertiary} />}
            />
            {emailError && (
              <Animated.Text entering={FadeInDown.duration(200)} style={styles.fieldError}>{emailError}</Animated.Text>
            )}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <GlassInput
              value={passwordValue}
              onChangeText={(v) => setField('password', v)}
              onBlur={() => validateField('password', registerSchema.password)}
              placeholder="At least 6 characters"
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
              <Animated.Text entering={FadeInDown.duration(200)} style={styles.fieldError}>{passwordError}</Animated.Text>
            )}
          </View>

          <GlassButton
            title={isSubmitting ? 'Creating account...' : 'Create Account'}
            onPress={handleRegister}
            variant="primary"
            disabled={isSubmitting}
            icon={!isSubmitting ? <ArrowRight size={18} color={colors.text.inverse} weight="bold" /> : undefined}
            style={styles.submitBtn}
          />
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(500).duration(600).easing(Easing.out(Easing.cubic))} style={styles.footer}>
          <Text style={styles.footerText}>Already have an account?</Text>
          <Pressable
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.replace('/auth/login'); }}
          >
            <Text style={styles.footerLink}> Sign in</Text>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.primary },
  content: { paddingHorizontal: 24 },
  header: { marginBottom: 20 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 8 },
  backText: { ...typography.labelLarge, color: colors.accent.primary },
  logoContainer: { alignItems: 'center', marginBottom: 36 },
  brandName: { fontFamily: 'CormorantGaramond_600SemiBold', fontSize: 26, lineHeight: 32, color: colors.text.primary, marginTop: 14 },
  tagline: { ...typography.bodySmall, color: colors.text.tertiary, marginTop: 4 },
  form: {
    backgroundColor: colors.glass.bg,
    borderRadius: radius['2xl'],
    padding: 24,
    borderWidth: 1,
    borderColor: colors.glass.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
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
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 32, gap: 4 },
  footerText: { ...typography.bodyMedium, color: colors.text.secondary },
  footerLink: { ...typography.bodyMedium, color: colors.accent.primary, fontFamily: 'DMSans_600SemiBold' },
});
