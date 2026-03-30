// app/auth/register.tsx - Light register screen
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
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
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { register } from '../../services/api';
import { setHasSeenOnboarding } from '../../services/storage';
import { useStore } from '../../store/useStore';
import { useFormStore, registerSchema } from '../../store/useFormStore';

// Light-themed input
function LightInput({
  value,
  onChangeText,
  onBlur,
  placeholder,
  secureTextEntry,
  keyboardType,
  autoCapitalize,
  autoComplete,
  leftIcon,
  rightIcon,
  hasError,
}: any) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[
      lightInputStyles.container,
      focused && lightInputStyles.focused,
      hasError && lightInputStyles.error,
    ]}>
      {leftIcon && <View style={lightInputStyles.iconLeft}>{leftIcon}</View>}
      <TextInput
        style={lightInputStyles.input}
        value={value}
        onChangeText={onChangeText}
        onBlur={() => { setFocused(false); onBlur?.(); }}
        onFocus={() => setFocused(true)}
        placeholder={placeholder}
        placeholderTextColor={colors.text.tertiary}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoComplete={autoComplete}
      />
      {rightIcon && <View style={lightInputStyles.iconRight}>{rightIcon}</View>}
    </View>
  );
}

const lightInputStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.neutral.sand,
    paddingHorizontal: 16,
    height: 52,
  },
  focused: {
    borderColor: colors.accent.primary,
  },
  error: {
    borderColor: colors.semantic.error,
  },
  iconLeft: {
    marginRight: 10,
  },
  iconRight: {
    marginLeft: 10,
  },
  input: {
    flex: 1,
    fontFamily: fonts.sans.regular,
    fontSize: 15,
    color: colors.text.primary,
    paddingVertical: 0,
  },
});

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
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.replace({ pathname: '/auth/verify-email', params: { email: emailValue.trim() } } as any);
      } else if (res.token && res.user) {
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
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 48 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Back button */}
        <Animated.View entering={FadeInDown.delay(60).duration(380).easing(Easing.out(Easing.cubic))}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft size={18} color={colors.accent.primary} />
            <Text style={styles.backText}>Back</Text>
          </Pressable>
        </Animated.View>

        {/* Heading */}
        <Animated.View
          entering={FadeInDown.delay(140).duration(460).easing(Easing.out(Easing.cubic))}
          style={styles.headingBlock}
        >
          <Text style={styles.heading}>Create account.</Text>
          <Text style={styles.subheading}>Join thousands of style explorers</Text>
        </Animated.View>

        {/* Form */}
        <Animated.View
          entering={FadeInDown.delay(240).duration(460).easing(Easing.out(Easing.cubic))}
          style={styles.form}
        >
          {serverError && (
            <Animated.View entering={FadeInDown.duration(220)} style={styles.serverError}>
              <Text style={styles.serverErrorText}>{serverError}</Text>
            </Animated.View>
          )}

          {/* Name */}
          <View style={styles.field}>
            <Text style={styles.label}>Full Name</Text>
            <LightInput
              value={nameValue}
              onChangeText={(v: string) => setField('name', v)}
              onBlur={() => validateField('name', registerSchema.name)}
              placeholder="Your name"
              autoCapitalize="words"
              autoComplete="name"
              leftIcon={<User size={17} color={nameError ? colors.semantic.error : colors.text.tertiary} />}
              hasError={!!nameError}
            />
            {nameError && (
              <Animated.Text entering={FadeInDown.duration(200)} style={styles.fieldError}>{nameError}</Animated.Text>
            )}
          </View>

          {/* Email */}
          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <LightInput
              value={emailValue}
              onChangeText={(v: string) => setField('email', v)}
              onBlur={() => validateField('email', registerSchema.email)}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              leftIcon={<EnvelopeSimple size={17} color={emailError ? colors.semantic.error : colors.text.tertiary} />}
              hasError={!!emailError}
            />
            {emailError && (
              <Animated.Text entering={FadeInDown.duration(200)} style={styles.fieldError}>{emailError}</Animated.Text>
            )}
          </View>

          {/* Password */}
          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <LightInput
              value={passwordValue}
              onChangeText={(v: string) => setField('password', v)}
              onBlur={() => validateField('password', registerSchema.password)}
              placeholder="At least 6 characters"
              secureTextEntry={!showPassword}
              leftIcon={<LockSimple size={17} color={passwordError ? colors.semantic.error : colors.text.tertiary} />}
              rightIcon={
                <Pressable onPress={() => setShowPassword((p) => !p)} hitSlop={8}>
                  {showPassword
                    ? <EyeSlash size={17} color={colors.text.tertiary} />
                    : <Eye size={17} color={colors.text.tertiary} />}
                </Pressable>
              }
              hasError={!!passwordError}
            />
            {passwordError && (
              <Animated.Text entering={FadeInDown.duration(200)} style={styles.fieldError}>{passwordError}</Animated.Text>
            )}
          </View>
        </Animated.View>

        {/* Create account button */}
        <Animated.View
          entering={FadeInDown.delay(360).duration(460).easing(Easing.out(Easing.cubic))}
          style={styles.ctaWrap}
        >
          <Pressable
            onPress={handleRegister}
            disabled={isSubmitting}
            style={({ pressed }) => [styles.ctaBtn, (pressed || isSubmitting) && styles.ctaPressed]}
          >
            <LinearGradient
              colors={isSubmitting
                ? [colors.neutral.sand, colors.neutral.cool]
                : [colors.accent.gradient1, colors.accent.gradient2]}
              style={styles.ctaGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.ctaText}>
                {isSubmitting ? 'Creating account…' : 'Create Account'}
              </Text>
              {!isSubmitting && <ArrowRight size={17} color="#FFFFFF" weight="bold" />}
            </LinearGradient>
          </Pressable>
        </Animated.View>

        {/* Footer */}
        <Animated.View
          entering={FadeInUp.delay(440).duration(460).easing(Easing.out(Easing.cubic))}
          style={styles.footer}
        >
          <Text style={styles.footerText}>Already have an account?</Text>
          <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.replace('/auth/login'); }}>
            <Text style={styles.footerLink}> Sign in</Text>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  content: {
    paddingHorizontal: 24,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 8,
    marginBottom: 8,
  },
  backText: {
    fontFamily: fonts.sans.medium,
    fontSize: 14,
    color: colors.accent.primary,
  },
  headingBlock: {
    marginBottom: 32,
    marginTop: 8,
  },
  heading: {
    fontFamily: fonts.serif.semiBold,
    fontSize: 34,
    lineHeight: 40,
    color: colors.text.primary,
    letterSpacing: -0.4,
    marginBottom: 8,
  },
  subheading: {
    fontFamily: fonts.sans.regular,
    fontSize: 15,
    color: colors.text.secondary,
  },
  form: {
    gap: 0,
    marginBottom: 8,
  },
  serverError: {
    backgroundColor: 'rgba(211,47,47,0.08)',
    borderRadius: radius.md,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(211,47,47,0.20)',
  },
  serverErrorText: {
    fontFamily: fonts.sans.regular,
    fontSize: 13,
    color: colors.semantic.error,
  },
  field: {
    marginBottom: 16,
  },
  label: {
    fontFamily: fonts.sans.medium,
    fontSize: 11,
    color: colors.text.tertiary,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  fieldError: {
    fontFamily: fonts.sans.regular,
    fontSize: 11,
    color: colors.semantic.error,
    marginTop: 5,
    paddingLeft: 2,
  },
  ctaWrap: {
    marginTop: 8,
    marginBottom: 4,
    borderRadius: radius.xl,
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 14,
    elevation: 7,
  },
  ctaBtn: {
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
  ctaGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 17,
    gap: 10,
  },
  ctaText: {
    fontFamily: fonts.sans.semiBold,
    fontSize: 16,
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  ctaPressed: {
    opacity: 0.82,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 32,
    gap: 2,
  },
  footerText: {
    fontFamily: fonts.sans.regular,
    fontSize: 14,
    color: colors.text.secondary,
  },
  footerLink: {
    fontFamily: fonts.sans.semiBold,
    fontSize: 14,
    color: colors.accent.primary,
  },
});
