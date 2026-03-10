// app/subscription.tsx - Premium paywall screen
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  X,
  Sparkle,
  Check,
  Crown,
} from 'phosphor-react-native';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { spacing, radius } from '../theme/spacing';
import { GlassCard, GlassButton, GlassChip } from '../components/ui';

const features = [
  'Unlimited translations',
  'Full brand catalogue',
  'Virtual try-on',
  'Wardrobe integration',
  'Priority AI processing',
];

export default function SubscriptionScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [isYearly, setIsYearly] = useState(false);

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleSubscribe = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    // In a real app, initiate payment flow
    router.back();
  };

  const monthlyPrice = '£4.99';
  const yearlyPrice = '£39.99';
  const yearlyMonthly = '£3.33';

  return (
    <View style={styles.container}>
      {/* Animated gradient background */}
      <LinearGradient
        colors={[colors.accent.primary + '20', colors.metallic.gold + '10', colors.bg.gradient2]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Background orbs */}
      <View style={[styles.orb, styles.orb1]} />
      <View style={[styles.orb, styles.orb2]} />

      {/* Close button */}
      <Pressable
        style={[styles.closeButton, { top: insets.top + 16 }]}
        onPress={handleClose}
      >
        <X size={24} color={colors.text.primary} weight="bold" />
      </Pressable>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 80, paddingBottom: insets.bottom + 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Animated.View entering={FadeIn.delay(100)} style={styles.header}>
          <View style={styles.crownContainer}>
            <Crown size={48} color={colors.metallic.gold} weight="fill" />
          </View>
          <Text style={styles.title}>Unlock Style Bridge Pro</Text>
          <Text style={styles.subtitle}>
            Get unlimited access to all features
          </Text>
        </Animated.View>

        {/* Features */}
        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <GlassCard style={styles.featuresCard}>
            {features.map((feature, index) => (
              <Animated.View
                key={feature}
                entering={FadeInDown.delay(250 + index * 50).springify()}
                style={styles.featureRow}
              >
                <View style={styles.checkIcon}>
                  <Check size={14} color={colors.semantic.success} weight="bold" />
                </View>
                <Text style={styles.featureText}>{feature}</Text>
              </Animated.View>
            ))}
          </GlassCard>
        </Animated.View>

        {/* Pricing toggle */}
        <Animated.View entering={FadeInUp.delay(400).springify()} style={styles.pricingContainer}>
          <View style={styles.toggleContainer}>
            <Pressable
              style={[
                styles.toggleOption,
                !isYearly && styles.toggleOptionActive,
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setIsYearly(false);
              }}
            >
              <Text
                style={[
                  styles.toggleText,
                  !isYearly && styles.toggleTextActive,
                ]}
              >
                Monthly
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.toggleOption,
                isYearly && styles.toggleOptionActive,
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setIsYearly(true);
              }}
            >
              <Text
                style={[
                  styles.toggleText,
                  isYearly && styles.toggleTextActive,
                ]}
              >
                Yearly
              </Text>
              {isYearly && (
                <View style={styles.saveBadge}>
                  <Text style={styles.saveText}>SAVE 33%</Text>
                </View>
              )}
            </Pressable>
          </View>

          <View style={styles.priceContainer}>
            <Text style={styles.priceValue}>
              {isYearly ? yearlyPrice : monthlyPrice}
            </Text>
            <Text style={styles.pricePeriod}>
              {isYearly ? '/year' : '/month'}
            </Text>
          </View>
          {isYearly && (
            <Text style={styles.priceBreakdown}>
              That's just {yearlyMonthly}/month
            </Text>
          )}
        </Animated.View>

        {/* CTA */}
        <Animated.View entering={FadeInUp.delay(500).springify()} style={styles.ctaContainer}>
          <GlassButton
            title="Start Free Trial"
            onPress={handleSubscribe}
            icon={<Sparkle size={18} color="#FFF" weight="fill" />}
          />
          <Pressable onPress={handleClose}>
            <Text style={styles.maybeLater}>Maybe later</Text>
          </Pressable>
          <Text style={styles.trialText}>
            7-day free trial · Cancel anytime
          </Text>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  orb: {
    position: 'absolute',
    borderRadius: 200,
  },
  orb1: {
    width: 400,
    height: 400,
    top: -100,
    right: -100,
    backgroundColor: colors.accent.primary,
    opacity: 0.08,
  },
  orb2: {
    width: 300,
    height: 300,
    bottom: 100,
    left: -100,
    backgroundColor: colors.metallic.gold,
    opacity: 0.06,
  },
  closeButton: {
    position: 'absolute',
    right: 20,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.glass.bg,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.glass.border,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  crownContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.metallic.gold + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    ...typography.displayMedium,
    color: colors.text.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    ...typography.bodyLarge,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  featuresCard: {
    marginBottom: 32,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  checkIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.semantic.success + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  featureText: {
    ...typography.bodyLarge,
    color: colors.text.primary,
  },
  pricingContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: colors.glass.bg,
    borderRadius: radius.full,
    padding: 4,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.glass.border,
  },
  toggleOption: {
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: radius.full,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  toggleOptionActive: {
    backgroundColor: colors.accent.primary,
  },
  toggleText: {
    ...typography.labelLarge,
    color: colors.text.secondary,
  },
  toggleTextActive: {
    color: '#FFF',
  },
  saveBadge: {
    backgroundColor: colors.metallic.gold,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  saveText: {
    ...typography.mono,
    fontSize: 8,
    color: colors.text.inverse,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  priceValue: {
    ...typography.displayLarge,
    fontSize: 48,
    color: colors.text.primary,
  },
  pricePeriod: {
    ...typography.bodyLarge,
    color: colors.text.tertiary,
    marginLeft: 4,
  },
  priceBreakdown: {
    ...typography.bodySmall,
    color: colors.text.secondary,
    marginTop: 8,
  },
  ctaContainer: {
    gap: 16,
    alignItems: 'center',
  },
  maybeLater: {
    ...typography.bodyMedium,
    color: colors.text.tertiary,
  },
  trialText: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
  },
});
