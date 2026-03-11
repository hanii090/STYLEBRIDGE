// app/auth/register.tsx - Registration screen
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
import { EnvelopeSimple, LockSimple, ArrowRight, User, Eye, EyeSlash } from 'phosphor-react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { GlassButton, GlassInput } from '../../components/ui';
import { register } from '../../services/api';
import { useStore } from '../../store/useStore';

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setCurrentUser, setHasCompletedOnboarding } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password) {
      Alert.alert('Missing fields', 'Please fill in all fields.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Weak password', 'Password must be at least 6 characters.');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    try {
      const res = await register({ name: name.trim(), email: email.trim(), password });
      setCurrentUser(res.user);
      setHasCompletedOnboarding(true);
      router.replace('/(tabs)');
    } catch (err: any) {
      const msg = err?.response?.data?.detail || 'Registration failed. Please try again.';
      Alert.alert('Error', msg);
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
        {/* Header */}
        <Animated.View entering={FadeInDown.delay(50).springify()} style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>← Back</Text>
          </Pressable>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(100).springify()} style={styles.logoContainer}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>SB</Text>
          </View>
          <Text style={styles.brandName}>Create your account</Text>
          <Text style={styles.tagline}>Join thousands of style explorers</Text>
        </Animated.View>

        {/* Form */}
        <Animated.View entering={FadeInDown.delay(160).springify()} style={styles.form}>
          <View style={styles.field}>
            <Text style={styles.label}>Full Name</Text>
            <GlassInput
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              autoCapitalize="words"
              autoComplete="name"
              leftIcon={<User size={18} color={colors.text.tertiary} />}
            />
          </View>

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
              placeholder="At least 6 characters"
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
            title={loading ? 'Creating account...' : 'Create Account'}
            onPress={handleRegister}
            variant="primary"
            disabled={loading}
            icon={!loading ? <ArrowRight size={18} color="#FFF" weight="bold" /> : undefined}
            style={styles.submitBtn}
          />
        </Animated.View>

        {/* Login link */}
        <Animated.View entering={FadeInUp.delay(300).springify()} style={styles.footer}>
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
  content: { paddingHorizontal: 24, paddingTop: 16 },
  header: { marginBottom: 24 },
  backBtn: { alignSelf: 'flex-start', paddingVertical: 8 },
  backText: { ...typography.labelLarge, color: colors.accent.primary },
  logoContainer: { alignItems: 'center', marginBottom: 40 },
  logo: {
    width: 64, height: 64, borderRadius: 18,
    backgroundColor: colors.accent.primary,
    justifyContent: 'center', alignItems: 'center', marginBottom: 12,
  },
  logoText: { ...typography.displaySmall, color: '#FFF', fontWeight: '700', fontSize: 24 },
  brandName: { ...typography.headlineLarge, color: colors.text.primary },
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
  field: { marginBottom: 16 },
  label: { ...typography.labelMedium, color: colors.text.secondary, marginBottom: 8 },
  submitBtn: { marginTop: 8 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  footerText: { ...typography.bodyMedium, color: colors.text.secondary },
  footerLink: { ...typography.bodyMedium, color: colors.accent.primary, fontWeight: '600' },
});
