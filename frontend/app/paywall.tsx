// app/paywall.tsx — Full-screen RevenueCat paywall
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  ActivityIndicator,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { type PurchasesPackage } from 'react-native-purchases';
import { getOfferings, purchasePackage, restorePurchases } from '../services/revenuecat';
import { usePurchases } from '../hooks/usePurchases';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { radius } from '../theme/spacing';

const PERKS = [
  { emoji: '✨', text: 'Unlimited try-ons every day' },
  { emoji: '⚡', text: 'Priority AI processing' },
  { emoji: '💾', text: 'Unlimited saved looks' },
  { emoji: '🚫', text: 'No ads, ever' },
];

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
        // Default-select the annual package if present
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
        await refresh();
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
        await refresh();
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
      <Pressable style={styles.closeBtn} onPress={handleClose} hitSlop={12}>
        <Text style={styles.closeBtnText}>✕</Text>
      </Pressable>

      {/* Hero */}
      <Animated.View
        entering={FadeInDown.delay(60).duration(340).easing(Easing.out(Easing.cubic))}
        style={styles.hero}
      >
        <LinearGradient
          colors={[colors.accent.gradient1, colors.accent.gradient2]}
          style={styles.crownCircle}
        >
          <Text style={styles.crownEmoji}>👑</Text>
        </LinearGradient>
        <Text style={styles.heroTitle}>StyleBridge Pro</Text>
        <Text style={styles.heroSub}>
          You've used your free try-on for today.{'\n'}Go Pro for unlimited access.
        </Text>
      </Animated.View>

      {/* Perks */}
      <Animated.View
        entering={FadeInDown.delay(140).duration(340).easing(Easing.out(Easing.cubic))}
        style={styles.perksCard}
      >
        {PERKS.map((perk) => (
          <View key={perk.text} style={styles.perkRow}>
            <Text style={styles.perkEmoji}>{perk.emoji}</Text>
            <Text style={styles.perkText}>{perk.text}</Text>
          </View>
        ))}
      </Animated.View>

      {/* Plan selector */}
      <Animated.View
        entering={FadeInDown.delay(220).duration(340).easing(Easing.out(Easing.cubic))}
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
              <Pressable
                key={pkg.identifier}
                style={[styles.planCard, isSelected && styles.planCardSelected]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedPkg(pkg);
                }}
              >
                {isAnnual && (
                  <View style={styles.saveBadge}>
                    <Text style={styles.saveBadgeText}>BEST VALUE</Text>
                  </View>
                )}
                <Text style={[styles.planPrice, isSelected && styles.planPriceSelected]}>
                  {formatPrice(pkg)}
                </Text>
                <Text style={[styles.planPeriod, isSelected && styles.planPeriodSelected]}>
                  per {period}
                </Text>
              </Pressable>
            );
          })
        ) : (
          /* Fallback when no RevenueCat key is configured */
          <View style={styles.noOffering}>
            <Text style={styles.noOfferingText}>
              Subscription plans are not yet configured.{'\n'}Check back soon!
            </Text>
          </View>
        )}
      </Animated.View>

      {/* CTA */}
      <Animated.View
        entering={FadeInUp.delay(280).duration(340).easing(Easing.out(Easing.cubic))}
        style={[styles.ctaContainer, { paddingBottom: insets.bottom + 20 }]}
      >
        <Pressable
          style={[styles.ctaBtn, (!selectedPkg || purchasing) && styles.ctaBtnDisabled]}
          onPress={handlePurchase}
          disabled={!selectedPkg || purchasing}
        >
          {purchasing ? (
            <ActivityIndicator color={colors.text.inverse} />
          ) : (
            <Text style={styles.ctaBtnText}>
              {selectedPkg ? `Subscribe — ${formatPrice(selectedPkg)}/${periodLabel(selectedPkg)}` : 'Subscribe'}
            </Text>
          )}
        </Pressable>

        <Pressable onPress={handleRestore} disabled={restoring} style={styles.restoreBtn}>
          <Text style={styles.restoreBtnText}>
            {restoring ? 'Restoring…' : 'Restore Purchases'}
          </Text>
        </Pressable>

        <Text style={styles.legalText}>
          Subscription auto-renews. Cancel anytime in App Store settings.
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
    paddingHorizontal: 24,
  },
  closeBtn: {
    alignSelf: 'flex-end',
    marginTop: 12,
    padding: 8,
  },
  closeBtnText: {
    fontSize: 18,
    color: colors.text.tertiary,
  },
  hero: {
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 28,
    gap: 10,
  },
  crownCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  crownEmoji: {
    fontSize: 32,
  },
  heroTitle: {
    ...typography.displaySmall,
    color: colors.text.primary,
    textAlign: 'center',
  },
  heroSub: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  perksCard: {
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.card.border,
    padding: 20,
    gap: 14,
    marginBottom: 20,
  },
  perkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  perkEmoji: {
    fontSize: 20,
    width: 28,
    textAlign: 'center',
  },
  perkText: {
    ...typography.bodyMedium,
    color: colors.text.primary,
    flex: 1,
  },
  plansRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  planCard: {
    flex: 1,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.card.border,
    backgroundColor: colors.card.bg,
    padding: 16,
    alignItems: 'center',
    gap: 4,
    position: 'relative',
    minHeight: 90,
    justifyContent: 'center',
  },
  planCardSelected: {
    borderColor: colors.accent.primary,
    backgroundColor: colors.accent.muted,
  },
  saveBadge: {
    position: 'absolute',
    top: -12,
    backgroundColor: colors.accent.primary,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  saveBadgeText: {
    fontSize: 9,
    color: colors.text.inverse,
    fontFamily: 'DMSans_700Bold',
    letterSpacing: 0.8,
  },
  planPrice: {
    ...typography.headlineLarge,
    color: colors.text.secondary,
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
  ctaContainer: {
    gap: 12,
    alignItems: 'center',
  },
  ctaBtn: {
    width: '100%',
    backgroundColor: colors.accent.primary,
    borderRadius: radius.full,
    paddingVertical: 18,
    alignItems: 'center',
  },
  ctaBtnDisabled: {
    opacity: 0.5,
  },
  ctaBtnText: {
    ...typography.labelLarge,
    color: colors.text.inverse,
    fontSize: 16,
  },
  restoreBtn: {
    paddingVertical: 6,
  },
  restoreBtnText: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
    textDecorationLine: 'underline',
  },
  legalText: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
    textAlign: 'center',
    fontSize: 10,
    opacity: 0.7,
  },
});
