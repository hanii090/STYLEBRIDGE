// app/subscription.tsx - Subscription screen with warm design
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Linking,
} from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  X,
  Sparkle,
  Check,
  Crown,
} from '../icons';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { spacing, radius } from '../theme/spacing';
import { Card, Button, Chip } from '../components/ui';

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
    const price = isYearly ? 'Rs. 9,999/year' : 'Rs. 999/month';
    Alert.alert(
      'Join the Pro Waitlist',
      `StyleBridge Pro (${price}) is launching soon! Message us on WhatsApp to get early access and a launch discount.`,
      [
        { text: 'Message on WhatsApp', onPress: () => {
          const msg = encodeURIComponent(
            `Hi! I want early access to StyleBridge Pro (${price}). Please add me to the waitlist.`
          );
          Linking.openURL(`whatsapp://send?phone=&text=${msg}`).catch(() =>
            Linking.openURL('https://stylebridge.app')
          );
        }},
        { text: 'Maybe Later', style: 'cancel' },
      ]
    );
  };

  return (
    <View style={styles.container}>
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
            <Crown size={40} color={colors.accent.primary} weight="fill" />
          </View>
          <Text style={styles.title}>Style Bridge Pro</Text>
          <Text style={styles.subtitle}>
            Get unlimited access to all features
          </Text>
        </Animated.View>

        {/* Features */}
        <Animated.View entering={FadeInDown.delay(200).duration(360).easing(Easing.out(Easing.cubic))}>
          <Card variant="elevated" style={styles.featuresCard}>
            {features.map((feature, index) => (
              <Animated.View
                key={feature}
                entering={FadeInDown.delay(250 + index * 50).duration(300).easing(Easing.out(Easing.cubic))}
                style={styles.featureRow}
              >
                <View style={styles.checkIcon}>
                  <Check size={14} color={colors.semantic.success} weight="bold" />
                </View>
                <Text style={styles.featureText}>{feature}</Text>
              </Animated.View>
            ))}
          </Card>
        </Animated.View>

        {/* Pricing toggle */}
        <Animated.View entering={FadeInUp.delay(400).duration(340).easing(Easing.out(Easing.cubic))} style={styles.pricingContainer}>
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
            </Pressable>
          </View>

          <View style={styles.priceContainer}>
            <Text style={styles.priceValue}>
              {isYearly ? '£39.99' : '£4.99'}
            </Text>
            <Text style={styles.pricePeriod}>
              {isYearly ? '/year' : '/month'}
            </Text>
          </View>
          {isYearly && (
            <Text style={styles.priceBreakdown}>Save 33% - just £3.33/month</Text>
          )}
        </Animated.View>

        {/* CTA */}
        <Animated.View entering={FadeInUp.delay(500).duration(320).easing(Easing.out(Easing.cubic))} style={styles.ctaContainer}>
          <Button
            title="Start Free Trial"
            onPress={handleSubscribe}
            fullWidth
            icon={<Sparkle size={18} color={colors.text.inverse} weight="fill" />}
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
  closeButton: {
    position: 'absolute',
    right: 20,
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card.bg,
    justifyContent: 'center',
    alignItems: 'center',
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
    backgroundColor: colors.accent.muted,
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
    backgroundColor: colors.bg.tertiary,
    borderRadius: radius.full,
    padding: 4,
    marginBottom: 24,
  },
  toggleOption: {
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: radius.full,
  },
  toggleOptionActive: {
    backgroundColor: colors.accent.primary,
  },
  toggleText: {
    ...typography.labelLarge,
    color: colors.text.secondary,
  },
  toggleTextActive: {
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
    color: colors.semantic.success,
    marginTop: 8,
  },
  ctaContainer: {
    gap: 16,
    alignItems: 'center',
  },
  maybeLater: {
    ...typography.labelLarge,
    color: colors.text.tertiary,
  },
  trialText: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
  },
});
