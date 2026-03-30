// app/paywall.tsx — Professional Apple-inspired paywall with trial timeline
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import Animated, {
  FadeInDown,
  FadeInUp,
  Easing,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
  withRepeat,
  interpolateColor,
  ZoomIn,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useToast } from '../components/ToastProvider';
import { LinearGradient } from 'expo-linear-gradient';
import { type PurchasesPackage } from 'react-native-purchases';
import { getOfferings, purchasePackage, restorePurchases } from '../services/revenuecat';
import { saveSubscription, addCreditsToAccount } from '../services/api';
import { usePurchases } from '../hooks/usePurchases';
import { Crown, Sparkle, Check, X } from '../icons';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { radius } from '../theme/spacing';
import { track } from '../services/analytics';

const FEATURES = [
  { icon: Sparkle, title: 'Unlimited AI Try-Ons', sub: 'No monthly limits' },
  { icon: Crown, title: 'Priority Processing', sub: 'Faster generation' },
  { icon: Sparkle, title: 'Unlimited Saved Looks', sub: 'Build your lookbook' },
  { icon: Crown, title: 'Ad-Free Experience', sub: 'Zero interruptions' },
];

type PlanOption = 'monthly' | 'yearly' | 'credits';

const PLANS: { id: PlanOption; name: string; price: string; detail: string; badge?: string }[] = [
  { id: 'yearly', name: 'Zeba Unlimited', price: '£24.99', detail: '/year', badge: 'BEST VALUE' },
  { id: 'monthly', name: 'Zeba Unlimited', price: '£3.99', detail: '/month' },
  { id: 'credits', name: 'Credits Pack', price: '£1.99', detail: '20 try-ons' },
];

// Pulsing crown animation
function CrownPulse() {
  const scale = useSharedValue(1);
  const glow = useSharedValue(0.35);
  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1.08, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
    glow.value = withRepeat(
      withSequence(
        withTiming(0.55, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.3, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, []);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    shadowOpacity: glow.value,
  }));
  return (
    <Animated.View style={[styles.crownCircleWrap, style]}>
      <LinearGradient
        colors={[colors.accent.gradient1, colors.accent.gradient2]}
        style={styles.crownCircle}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Crown size={32} color={colors.text.inverse} weight="fill" />
      </LinearGradient>
    </Animated.View>
  );
}

export default function PaywallScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { refresh, addCredits, freeRemaining, creditBalance } = usePurchases();
  const toast = useToast();

  useEffect(() => { track('paywall_viewed'); }, []);

  const [offering, setOffering] = useState<any>(null);
  const [selectedPlan, setSelectedPlan] = useState<PlanOption>('yearly');
  const [purchasing, setPurchasing] = useState(false);
  const [restoring, setRestoring] = useState(false);

  // Map RevenueCat packages by type
  const [pkgMap, setPkgMap] = useState<Record<string, PurchasesPackage>>({});

  useEffect(() => {
    getOfferings().then((o) => {
      setOffering(o);
      if (o?.availablePackages?.length) {
        const map: Record<string, PurchasesPackage> = {};
        for (const pkg of o.availablePackages) {
          const id = pkg.identifier.toLowerCase();
          if (id.includes('year') || pkg.packageType === 'ANNUAL') map['yearly'] = pkg;
          else if (id.includes('month') || pkg.packageType === 'MONTHLY') map['monthly'] = pkg;
          else if (id.includes('credit')) map['credits'] = pkg;
        }
        setPkgMap(map);
      }
    });
  }, []);

  const handlePurchase = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setPurchasing(true);
    try {
      const pkg = pkgMap[selectedPlan];
      if (pkg) {
        const success = await purchasePackage(pkg, selectedPlan === 'credits');
        if (success) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          if (selectedPlan === 'credits') {
            await addCredits(20);
            try { await addCreditsToAccount(20, 'iap'); } catch {}
            toast.success('20 try-on credits have been added to your account.', 'Credits Added!');
            setTimeout(() => router.back(), 1500);
          } else {
            await refresh();
            try {
              await saveSubscription({
                plan_id: selectedPlan === 'yearly' ? 'pro_yearly' : 'pro_monthly',
                status: 'active',
                platform: 'ios',
                product_identifier: pkg.identifier,
              });
            } catch {}
            router.back();
          }
          return;
        }
      } else {
        // RevenueCat not configured — show info
        toast.info(`The ${selectedPlan} plan will be available shortly. Check back soon!`, 'Coming Soon');
      }
    } catch (e: any) {
      toast.error(e?.message ?? 'Something went wrong. Please try again.', 'Purchase Failed');
    } finally {
      setPurchasing(false);
    }
  };

  const handleRestore = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRestoring(true);
    try {
      const restored = await restorePurchases();
      if (restored) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        await refresh();
        try {
          await saveSubscription({
            plan_id: 'pro_restored',
            status: 'active',
            platform: 'ios',
          });
        } catch {}
        toast.success('Your Pro subscription has been restored.', 'Restored!');
        setTimeout(() => router.back(), 1500);
      } else {
        toast.warning('No active subscription found for this account.', 'Nothing to Restore');
      }
    } catch {
      toast.error('Please try again.', 'Restore Failed');
    } finally {
      setRestoring(false);
    }
  };

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  // Plan selection spring animation
  const planScale = useSharedValue(1);
  const handlePlanSelect = (id: PlanOption) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    planScale.value = withSequence(
      withSpring(0.97, { damping: 12, stiffness: 200 }),
      withSpring(1, { damping: 10, stiffness: 160 }),
    );
    setSelectedPlan(id);
  };
  const planAnimStyle = useAnimatedStyle(() => ({ transform: [{ scale: planScale.value }] }));

  const ctaLabel = selectedPlan === 'credits' ? 'Buy Credits Pack' : 'Start Free Trial';
  const ctaSub = selectedPlan === 'yearly'
    ? '£24.99/year. Cancel anytime.'
    : selectedPlan === 'monthly'
    ? '£3.99/month. Cancel anytime.'
    : '£1.99 one-time — 20 credits added instantly.';

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Close */}
      <Pressable style={styles.closeBtn} onPress={handleClose} hitSlop={14}>
        <X size={20} color={colors.text.tertiary} />
      </Pressable>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
        bounces={false}
      >
        {/* Hero */}
        <Animated.View
          entering={FadeInDown.delay(60).duration(500).easing(Easing.out(Easing.cubic))}
          style={styles.hero}
        >
          <CrownPulse />
          <Animated.Text
            entering={ZoomIn.delay(200).duration(400).easing(Easing.out(Easing.back(1.5)))}
            style={styles.heroTitle}
          >
            Zeba Pro
          </Animated.Text>
          <Animated.Text
            entering={FadeInUp.delay(320).duration(400).easing(Easing.out(Easing.cubic))}
            style={styles.heroSub}
          >
            Unlock unlimited AI virtual try-ons{'\n'}and premium features
          </Animated.Text>
        </Animated.View>

        {/* Feature grid */}
        <Animated.View
          entering={FadeInDown.delay(140).duration(400).easing(Easing.out(Easing.cubic))}
          style={styles.featuresGrid}
        >
          {FEATURES.map((feat, i) => (
            <View key={i} style={styles.featureItem}>
              <View style={styles.featureIcon}>
                <feat.icon size={20} color={colors.accent.primary} weight="duotone" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.featureTitle}>{feat.title}</Text>
                <Text style={styles.featureSub}>{feat.sub}</Text>
              </View>
            </View>
          ))}
        </Animated.View>

        {/* Free tier info */}
        <Animated.View
          entering={FadeInDown.delay(200).duration(400).easing(Easing.out(Easing.cubic))}
          style={styles.freeCard}
        >
          <View style={styles.freeCardHeader}>
            <Text style={styles.freeCardTitle}>Free Plan</Text>
            <Text style={styles.freeCardBadge}>Current</Text>
          </View>
          <Text style={styles.freeCardDetail}>5 free try-ons per month</Text>
          <Text style={styles.freeCardRemaining}>
            {freeRemaining} free remaining{creditBalance > 0 ? ` · ${creditBalance} credits` : ''}
          </Text>
        </Animated.View>

        {/* Plan selector */}
        <Animated.View
          entering={FadeInDown.delay(260).duration(400).easing(Easing.out(Easing.cubic))}
          style={styles.plansColumn}
        >
          {PLANS.map((plan, idx) => {
            const isSelected = selectedPlan === plan.id;
            return (
              <Animated.View
                key={plan.id}
                entering={FadeInDown.delay(300 + idx * 60).duration(350).easing(Easing.out(Easing.cubic))}
              >
              <Pressable
                onPress={() => handlePlanSelect(plan.id)}
                style={[styles.planCard, isSelected && styles.planCardSelected]}
              >
                {plan.badge && (
                  <View style={styles.saveBadge}>
                    <Text style={styles.saveBadgeText}>{plan.badge}</Text>
                  </View>
                )}
                {isSelected && (
                  <View style={styles.planCheck}>
                    <Check size={14} color={colors.text.inverse} weight="bold" />
                  </View>
                )}
                <View style={styles.planInfo}>
                  <Text style={[styles.planName, isSelected && styles.planNameSelected]}>{plan.name}</Text>
                  <Text style={styles.planDetail}>{plan.detail}</Text>
                </View>
                <Text style={[styles.planPrice, isSelected && styles.planPriceSelected]}>
                  {plan.price}
                </Text>
              </Pressable>
              </Animated.View>
            );
          })}
        </Animated.View>

        {/* Social proof */}
        <Animated.View
          entering={FadeInUp.delay(300).duration(400).easing(Easing.out(Easing.cubic))}
          style={styles.socialProof}
        >
          <Text style={styles.socialText}>Trusted by 10,000+ fashion lovers</Text>
        </Animated.View>

        {/* CTA */}
        <Animated.View
          entering={FadeInUp.delay(340).duration(400).easing(Easing.out(Easing.cubic))}
          style={styles.ctaContainer}
        >
          <Pressable
            style={[styles.ctaBtn, purchasing && styles.ctaBtnDisabled]}
            onPress={handlePurchase}
            disabled={purchasing}
          >
            <LinearGradient
              colors={
                !purchasing
                  ? [colors.accent.gradient1, colors.accent.gradient2]
                  : [colors.bg.tertiary, colors.bg.tertiary]
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.ctaGradient}
            >
              {purchasing ? (
                <ActivityIndicator color={colors.text.inverse} />
              ) : (
                <Text style={styles.ctaBtnText}>{ctaLabel}</Text>
              )}
            </LinearGradient>
          </Pressable>

          <Text style={styles.ctaPriceNote}>{ctaSub}</Text>

          <Pressable onPress={handleRestore} disabled={restoring} style={styles.restoreBtn}>
            <Text style={styles.restoreBtnText}>
              {restoring ? 'Restoring…' : 'Restore Purchases'}
            </Text>
          </Pressable>

          <Text style={styles.legalText}>
            Payment will be charged to your Apple ID account at confirmation of purchase.
            Subscription auto-renews unless cancelled at least 24 hours before the end of
            the current period. Manage in Settings {'>'} Apple ID {'>'} Subscriptions.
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
  scrollContent: {
    paddingHorizontal: 24,
  },
  closeBtn: {
    position: 'absolute',
    top: 0,
    right: 20,
    zIndex: 10,
    marginTop: 12,
    padding: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.bg.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  hero: {
    alignItems: 'center',
    marginTop: 56,
    marginBottom: 28,
    gap: 10,
  },
  crownCircleWrap: {
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  crownCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroTitle: {
    ...typography.displaySmall,
    color: colors.text.primary,
    textAlign: 'center',
    fontFamily: 'Meghan-Regular',
    fontSize: 32,
  },
  heroSub: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  featuresGrid: {
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.card.border,
    padding: 18,
    gap: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.accent.muted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  featureTitle: {
    ...typography.headlineSmall,
    color: colors.text.primary,
  },
  featureSub: {
    ...typography.caption,
    color: colors.text.tertiary,
    marginTop: 1,
  },
  freeCard: {
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.card.border,
    padding: 18,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  freeCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  freeCardTitle: {
    ...typography.headlineSmall,
    color: colors.text.primary,
  },
  freeCardBadge: {
    ...typography.caption,
    color: colors.accent.primary,
    fontFamily: 'DMSans_600SemiBold',
    backgroundColor: colors.accent.muted,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    overflow: 'hidden',
  },
  freeCardDetail: {
    ...typography.bodySmall,
    color: colors.text.secondary,
  },
  freeCardRemaining: {
    ...typography.caption,
    color: colors.text.tertiary,
    marginTop: 4,
  },
  plansColumn: {
    gap: 12,
    marginBottom: 16,
  },
  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.card.border,
    backgroundColor: colors.card.bg,
    paddingHorizontal: 16,
    paddingVertical: 18,
    gap: 12,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  planCardSelected: {
    borderColor: colors.accent.primary,
    backgroundColor: colors.accent.muted,
    shadowColor: colors.accent.primary,
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  planCheck: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accent.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveBadge: {
    position: 'absolute',
    top: -12,
    alignSelf: 'center',
    backgroundColor: colors.metallic.gold,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 12,
    shadowColor: colors.metallic.gold,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
    zIndex: 10,
  },
  saveBadgeText: {
    fontSize: 9,
    color: '#FFF',
    fontFamily: 'DMSans_700Bold',
    letterSpacing: 1,
    textAlign: 'center',
  },
  planInfo: {
    flex: 1,
  },
  planName: {
    ...typography.headlineSmall,
    color: colors.text.primary,
  },
  planNameSelected: {
    color: colors.accent.primary,
  },
  planDetail: {
    ...typography.caption,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  planPrice: {
    ...typography.headlineLarge,
    color: colors.text.secondary,
    fontSize: 20,
  },
  planPriceSelected: {
    color: colors.accent.primary,
  },
  socialProof: {
    alignItems: 'center',
    marginBottom: 20,
  },
  socialText: {
    ...typography.caption,
    color: colors.text.tertiary,
    fontFamily: 'DMSans_500Medium',
    letterSpacing: 0.5,
  },
  ctaContainer: {
    gap: 10,
    alignItems: 'center',
  },
  ctaBtn: {
    width: '100%',
    borderRadius: radius.full,
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  ctaGradient: {
    paddingVertical: 18,
    alignItems: 'center',
    borderRadius: radius.full,
  },
  ctaBtnDisabled: {
    opacity: 0.5,
    shadowOpacity: 0,
  },
  ctaBtnText: {
    ...typography.labelLarge,
    color: colors.text.inverse,
    fontSize: 17,
    letterSpacing: 0.3,
  },
  ctaPriceNote: {
    ...typography.caption,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
  restoreBtn: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.card.border,
    backgroundColor: colors.bg.secondary,
  },
  restoreBtnText: {
    ...typography.labelMedium,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  legalText: {
    ...typography.caption,
    color: colors.text.tertiary,
    textAlign: 'center',
    fontSize: 9,
    lineHeight: 14,
    opacity: 0.6,
    paddingHorizontal: 8,
  },
});
