// app/paywall.tsx — Professional Apple-inspired paywall with trial timeline
import React, { useEffect, useState, useRef } from 'react';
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
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { type PurchasesPackage } from 'react-native-purchases';
import { getOfferings, purchasePackage, restorePurchases } from '../services/revenuecat';
import { saveSubscription } from '../services/api';
import { usePurchases } from '../hooks/usePurchases';
import { Crown, Sparkle, Check, X } from '../icons';
import { JhalakLogoMark } from '../icons/JhalakLogo';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { radius } from '../theme/spacing';

const FEATURES = [
  { icon: Sparkle, title: 'Unlimited AI Try-Ons', sub: 'No daily limits' },
  { icon: Crown, title: 'Priority Processing', sub: 'Faster generation' },
  { icon: Sparkle, title: 'Unlimited Saved Looks', sub: 'Build your lookbook' },
  { icon: Crown, title: 'Ad-Free Experience', sub: 'Zero interruptions' },
];

const TIMELINE = [
  { day: 'Today', label: 'Full access unlocked', active: true },
  { day: 'Day 5', label: 'Reminder before trial ends', active: false },
  { day: 'Day 7', label: 'Subscription starts', active: false },
];

function PlanCard({
  pkg,
  isSelected,
  isAnnual,
  formatPrice,
  periodLabel,
  onSelect,
}: {
  pkg: PurchasesPackage;
  isSelected: boolean;
  isAnnual: boolean;
  formatPrice: (p: PurchasesPackage) => string;
  periodLabel: (p: PurchasesPackage) => string;
  onSelect: () => void;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  useEffect(() => {
    scale.value = withSpring(isSelected ? 1.03 : 1, { damping: 16, stiffness: 160 });
  }, [isSelected]);

  return (
    <Pressable onPress={onSelect}>
      <Animated.View
        style={[
          styles.planCard,
          isSelected && styles.planCardSelected,
          animStyle,
        ]}
      >
        {isAnnual && (
          <View style={styles.saveBadge}>
            <Text style={styles.saveBadgeText}>BEST VALUE</Text>
          </View>
        )}
        {isAnnual && <View style={{ height: 6 }} />}
        {isSelected && (
          <View style={styles.planCheck}>
            <Check size={14} color={colors.text.inverse} weight="bold" />
          </View>
        )}
        <Text style={[styles.planPrice, isSelected && styles.planPriceSelected]}>
          {formatPrice(pkg)}
        </Text>
        <Text style={[styles.planPeriod, isSelected && styles.planPeriodSelected]}>
          per {periodLabel(pkg)}
        </Text>
        {isAnnual && (
          <Text style={styles.planSavings}>Save 50%</Text>
        )}
      </Animated.View>
    </Pressable>
  );
}

export default function PaywallScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { refresh } = usePurchases();

  const [offering, setOffering] = useState<any>(null);
  const [selectedPkg, setSelectedPkg] = useState<PurchasesPackage | null>(null);
  const [purchasing, setPurchasing] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [loadingOffering, setLoadingOffering] = useState(true);

  useEffect(() => {
    getOfferings().then((o) => {
      setOffering(o);
      if (o?.availablePackages?.length) {
        const annual = o.availablePackages.find((p: PurchasesPackage) =>
          p.packageType === 'ANNUAL' || p.identifier.includes('year')
        );
        setSelectedPkg(annual ?? o.availablePackages[0]);
      }
      setLoadingOffering(false);
    });
  }, []);

  const handlePurchase = async () => {
    if (!selectedPkg) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setPurchasing(true);
    try {
      const success = await purchasePackage(selectedPkg);
      if (success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        await refresh();
        // Persist subscription to Supabase (fire-and-forget)
        try {
          const period = periodLabel(selectedPkg);
          await saveSubscription({
            plan_id: period === 'year' ? 'pro_yearly' : 'pro_monthly',
            status: 'active',
            platform: 'ios',
            product_identifier: selectedPkg.identifier,
          });
        } catch {}
        router.back();
      }
    } catch (e: any) {
      Alert.alert('Purchase failed', e?.message ?? 'Something went wrong. Please try again.');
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
        // Persist restored subscription to Supabase
        try {
          await saveSubscription({
            plan_id: 'pro_restored',
            status: 'active',
            platform: 'ios',
          });
        } catch {}
        Alert.alert('Restored!', 'Your Pro subscription has been restored.', [
          { text: 'Continue', onPress: () => router.back() },
        ]);
      } else {
        Alert.alert('Nothing to restore', 'No active subscription found for this account.');
      }
    } catch {
      Alert.alert('Restore failed', 'Please try again.');
    } finally {
      setRestoring(false);
    }
  };

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const formatPrice = (pkg: PurchasesPackage) => {
    const p = pkg.product;
    return p.priceString ?? `${p.price}`;
  };

  const periodLabel = (pkg: PurchasesPackage) => {
    const id = pkg.identifier.toLowerCase();
    if (id.includes('year') || pkg.packageType === 'ANNUAL') return 'year';
    return 'month';
  };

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
          entering={FadeInDown.delay(60).duration(400).easing(Easing.out(Easing.cubic))}
          style={styles.hero}
        >
          <LinearGradient
            colors={[colors.accent.gradient1, colors.accent.gradient2]}
            style={styles.crownCircle}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Crown size={32} color={colors.text.inverse} weight="fill" />
          </LinearGradient>
          <Text style={styles.heroTitle}>Jhalak Pro</Text>
          <Text style={styles.heroSub}>
            Unlock unlimited AI virtual try-ons{'\n'}and premium features
          </Text>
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

        {/* Trial timeline */}
        <Animated.View
          entering={FadeInDown.delay(200).duration(400).easing(Easing.out(Easing.cubic))}
          style={styles.timelineCard}
        >
          <Text style={styles.timelineTitle}>How your free trial works</Text>
          {TIMELINE.map((step, i) => (
            <View key={i} style={styles.timelineRow}>
              <View style={styles.timelineLeft}>
                <View style={[styles.timelineDot, step.active && styles.timelineDotActive]} />
                {i < TIMELINE.length - 1 && <View style={styles.timelineLine} />}
              </View>
              <View style={styles.timelineContent}>
                <Text style={[styles.timelineDay, step.active && styles.timelineDayActive]}>
                  {step.day}
                </Text>
                <Text style={styles.timelineLabel}>{step.label}</Text>
              </View>
            </View>
          ))}
        </Animated.View>

        {/* Plan selector */}
        <Animated.View
          entering={FadeInDown.delay(260).duration(400).easing(Easing.out(Easing.cubic))}
          style={styles.plansRow}
        >
          {loadingOffering ? (
            <ActivityIndicator color={colors.accent.primary} style={{ marginVertical: 24 }} />
          ) : offering?.availablePackages?.length ? (
            offering.availablePackages.map((pkg: PurchasesPackage) => {
              const isSelected = selectedPkg?.identifier === pkg.identifier;
              const period = periodLabel(pkg);
              const isAnnual = period === 'year';
              return (
                <PlanCard
                  key={pkg.identifier}
                  pkg={pkg}
                  isSelected={isSelected}
                  isAnnual={isAnnual}
                  formatPrice={formatPrice}
                  periodLabel={periodLabel}
                  onSelect={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedPkg(pkg);
                  }}
                />
              );
            })
          ) : (
            <View style={styles.noOffering}>
              <Text style={styles.noOfferingText}>
                Subscription plans are not yet configured.{'\n'}Check back soon!
              </Text>
            </View>
          )}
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
            style={[styles.ctaBtn, (!selectedPkg || purchasing) && styles.ctaBtnDisabled]}
            onPress={handlePurchase}
            disabled={!selectedPkg || purchasing}
          >
            <LinearGradient
              colors={
                selectedPkg && !purchasing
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
                <Text style={styles.ctaBtnText}>
                  {selectedPkg
                    ? `Start Free Trial`
                    : 'Subscribe'}
                </Text>
              )}
            </LinearGradient>
          </Pressable>

          <Text style={styles.ctaPriceNote}>
            {selectedPkg
              ? `Then ${formatPrice(selectedPkg)}/${periodLabel(selectedPkg)}. Cancel anytime.`
              : ''}
          </Text>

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
    backgroundColor: colors.bg.tertiary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hero: {
    alignItems: 'center',
    marginTop: 56,
    marginBottom: 28,
    gap: 10,
  },
  crownCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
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
  timelineCard: {
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.card.border,
    padding: 18,
    marginBottom: 20,
  },
  timelineTitle: {
    ...typography.labelMedium,
    color: colors.text.secondary,
    marginBottom: 16,
    textTransform: 'none' as any,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    minHeight: 44,
  },
  timelineLeft: {
    width: 24,
    alignItems: 'center',
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: colors.neutral.sand,
    backgroundColor: colors.bg.primary,
  },
  timelineDotActive: {
    borderColor: colors.accent.primary,
    backgroundColor: colors.accent.primary,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: colors.neutral.sand,
    marginVertical: 2,
  },
  timelineContent: {
    flex: 1,
    paddingLeft: 12,
    paddingBottom: 12,
  },
  timelineDay: {
    ...typography.labelSmall,
    color: colors.text.tertiary,
    fontSize: 11,
    textTransform: 'none' as any,
  },
  timelineDayActive: {
    color: colors.accent.primary,
  },
  timelineLabel: {
    ...typography.bodyMedium,
    color: colors.text.primary,
    marginTop: 1,
  },
  plansRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  planCard: {
    flex: 1,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.card.border,
    backgroundColor: colors.card.bg,
    paddingHorizontal: 12,
    paddingBottom: 18,
    paddingTop: 18,
    alignItems: 'center',
    gap: 4,
    position: 'relative',
    minHeight: 110,
    justifyContent: 'center',
  },
  planCardSelected: {
    borderColor: colors.accent.primary,
    backgroundColor: colors.accent.muted,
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
  planPrice: {
    ...typography.headlineLarge,
    color: colors.text.secondary,
    fontSize: 22,
    textAlign: 'center',
  },
  planPriceSelected: {
    color: colors.accent.primary,
  },
  planPeriod: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
  },
  planPeriodSelected: {
    color: colors.accent.secondary,
  },
  planSavings: {
    ...typography.caption,
    color: colors.metallic.gold,
    fontFamily: 'DMSans_600SemiBold',
    marginTop: 2,
  },
  noOffering: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
  },
  noOfferingText: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
    textAlign: 'center',
    lineHeight: 20,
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
    borderRadius: radius.md,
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
