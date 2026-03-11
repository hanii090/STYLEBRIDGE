// app/auth/login.tsx - Login screen
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { EnvelopeSimple, LockSimple, ArrowRight, Eye, EyeSlash } from 'phosphor-react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { GlassButton, GlassInput } from '../../components/ui';
import { login } from '../../services/api';
import { useStore } from '../../store/useStore';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setCurrentUser, setHasCompletedOnboarding } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Missing fields', 'Please enter your email and password.');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    try {
      const res = await login({ email: email.trim(), password });
      setCurrentUser(res.user);
      setHasCompletedOnboarding(true);
      router.replace('/(tabs)');
    } catch (err: any) {
      const msg = err?.response?.data?.detail || 'Invalid email or password.';
      Alert.alert('Login failed', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Logo */}
        <Animated.View entering={FadeInDown.delay(50).springify()} style={styles.logoContainer}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>SB</Text>
          </View>
          <Text style={styles.brandName}>STYLE BRIDGE</Text>
          <Text style={styles.tagline}>Your AI fashion translator</Text>
        </Animated.View>

        {/* Form */}
        <Animated.View entering={FadeInDown.delay(150).springify()} style={styles.form}>
          <Text style={styles.formTitle}>Welcome back</Text>

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <GlassInput
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              leftIcon={<EnvelopeSimple size={18} color={colors.text.tertiary} />}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <GlassInput
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              secureTextEntry={!showPassword}
              leftIcon={<LockSimple size={18} color={colors.text.tertiary} />}
              rightIcon={
                <Pressable onPress={() => setShowPassword((p) => !p)}>
                  {showPassword
                    ? <EyeSlash size={18} color={colors.text.tertiary} />
                    : <Eye size={18} color={colors.text.tertiary} />}
                </Pressable>
              }
            />
          </View>

          <GlassButton
            title={loading ? 'Signing in...' : 'Sign In'}
            onPress={handleLogin}
            variant="primary"
            disabled={loading}
            icon={!loading ? <ArrowRight size={18} color="#FFF" weight="bold" /> : undefined}
            style={styles.submitBtn}
          />
        </Animated.View>

        {/* Register link */}
        <Animated.View entering={FadeInUp.delay(300).springify()} style={styles.footer}>
          <Text style={styles.footerText}>Don't have an account?</Text>
          <Pressable
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/auth/register'); }}
          >
            <Text style={styles.footerLink}> Create one</Text>
          </Pressable>
        </Animated.View>

        {/* Skip for now (guest mode) */}
        <Animated.View entering={FadeInUp.delay(400).springify()} style={styles.skipContainer}>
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
  content: { paddingHorizontal: 24, paddingTop: 40 },
  logoContainer: { alignItems: 'center', marginBottom: 48 },
  logo: {
    width: 72, height: 72, borderRadius: 20,
    backgroundColor: colors.accent.primary,
    justifyContent: 'center', alignItems: 'center', marginBottom: 12,
  },
  logoText: { ...typography.displaySmall, color: '#FFF', fontWeight: '700', fontSize: 28 },
  brandName: { ...typography.labelMedium, color: colors.text.secondary, letterSpacing: 4 },
  tagline: { ...typography.bodySmall, color: colors.text.tertiary, marginTop: 4 },
  form: {
    backgroundColor: colors.card.bg,
    borderRadius: radius['2xl'],
    padding: 24,
    shadowColor: colors.card.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 4,
  },
  formTitle: { ...typography.headlineLarge, color: colors.text.primary, marginBottom: 24 },
  field: { marginBottom: 16 },
  label: { ...typography.labelMedium, color: colors.text.secondary, marginBottom: 8 },
  submitBtn: { marginTop: 8 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  footerText: { ...typography.bodyMedium, color: colors.text.secondary },
  footerLink: { ...typography.bodyMedium, color: colors.accent.primary, fontWeight: '600' },
  skipContainer: { alignItems: 'center', marginTop: 16 },
  skipText: { ...typography.bodySmall, color: colors.text.tertiary, textDecorationLine: 'underline' },
});
