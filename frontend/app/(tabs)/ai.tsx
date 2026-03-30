// app/(tabs)/ai.tsx — AI Features Hub: all AI tools in one place
import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Dimensions,
} from 'react-native';
import Animated, {
  FadeInDown,
  FadeInUp,
  Easing,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withSpring,
  withDelay,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  Sparkle, Palette, TShirt, Star, Crown,
  ChatIcon as ChatCircleDots,
} from '../../icons';
import { colors } from '../../theme/colors';
import { typography, fonts } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { useStore } from '../../store/useStore';
import { usePurchases } from '../../hooks/usePurchases';
import { track } from '../../services/analytics';

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_W = (SCREEN_W - 52) / 2;

interface AIFeatureCard {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<any>;
  iconBg: string;
  iconColor: string;
  route: string;
  isPro?: boolean;
  badge?: string;
}

const AI_FEATURES: AIFeatureCard[] = [
  {
    id: 'tryon',
    title: 'Virtual Try-On',
    subtitle: 'Wear any outfit from a screenshot',
    icon: TShirt,
    iconBg: colors.semantic.success + '20',
    iconColor: colors.semantic.success,
    route: '/tryon',
    badge: 'Popular',
  },
  {
    id: 'outfit_gen',
    title: 'Outfit Generator',
    subtitle: 'AI-styled looks for any occasion',
    icon: Sparkle,
    iconBg: colors.accent.muted,
    iconColor: colors.accent.primary,
    route: '/outfits/generate',
  },
  {
    id: 'color_analysis',
    title: 'Colour Analysis',
    subtitle: 'Discover your season & palette',
    icon: Palette,
    iconBg: colors.metallic.gold + '20',
    iconColor: colors.metallic.gold,
    route: '/profile/color-analysis',
    isPro: true,
  },
  {
    id: 'style_chat',
    title: 'Style Chat',
    subtitle: 'Ask the AI anything about style',
    icon: ChatCircleDots,
    iconBg: colors.glass.bg,
    iconColor: colors.text.secondary,
    route: '/chat',
  },
  {
    id: 'style_profile',
    title: 'Style Profile',
    subtitle: 'Define & refine your aesthetic',
    icon: Star,
    iconBg: colors.accent.muted,
    iconColor: colors.accent.primary,
    route: '/profile/style-profile',
  },
];

function PulsingOrb() {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0.15);
  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1.3, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.22, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.1, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, []);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));
  return (
    <Animated.View
      style={[{
        position: 'absolute',
        width: 200,
        height: 200,
        borderRadius: 100,
        backgroundColor: colors.accent.primary,
        top: -40,
        right: -40,
      }, style]}
    />
  );
}

function FeatureCard({ card, index }: { card: AIFeatureCard; index: number }) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const router = useRouter();
  const { isPro } = usePurchases();

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    scale.value = withSequence(
      withSpring(0.95, { damping: 10 }),
      withSpring(1, { damping: 8 }),
    );
    track('ai_feature_used', { feature: card.id });
    if (card.isPro && !isPro) {
      router.push('/paywall' as any);
    } else {
      router.push(card.route as any);
    }
  };

  return (
    <Animated.View
      entering={FadeInUp.delay(100 + index * 80).duration(400).easing(Easing.out(Easing.cubic))}
      style={animStyle}
    >
      <Pressable
        style={styles.featureCard}
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel={card.title}
      >
        {/* Badge */}
        {card.badge && (
          <View style={styles.cardBadge}>
            <Text style={styles.cardBadgeText}>{card.badge}</Text>
          </View>
        )}
        {card.isPro && !isPro && (
          <View style={[styles.cardBadge, styles.proBadge]}>
            <Crown size={8} color={colors.metallic.gold} weight="fill" />
            <Text style={[styles.cardBadgeText, { color: colors.metallic.gold }]}>PRO</Text>
          </View>
        )}

        {/* Icon */}
        <View style={[styles.featureIcon, { backgroundColor: card.iconBg }]}>
          <card.icon size={28} color={card.iconColor} weight="duotone" />
        </View>

        {/* Text */}
        <Text style={styles.featureTitle}>{card.title}</Text>
        <Text style={styles.featureSub}>{card.subtitle}</Text>
      </Pressable>
    </Animated.View>
  );
}

export default function AIHubScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isPro } = usePurchases();
  const { selectedGender } = useStore();
  const TAB_BAR_HEIGHT = 88;

  useEffect(() => {
    track('screen_view', { screen: 'ai_hub' });
  }, []);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 12, paddingBottom: insets.bottom + TAB_BAR_HEIGHT },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero Header */}
      <Animated.View
        entering={FadeInDown.delay(60).duration(480).easing(Easing.out(Easing.cubic))}
        style={styles.heroCard}
      >
        <PulsingOrb />
        <LinearGradient
          colors={[colors.accent.gradient1 + '20', colors.accent.gradient2 + '10']}
          style={StyleSheet.absoluteFillObject}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
        <View style={styles.heroContent}>
          <View style={styles.heroIconWrap}>
            <LinearGradient
              colors={[colors.accent.gradient1, colors.accent.gradient2]}
              style={styles.heroIconGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Sparkle size={26} color="#FFF" weight="fill" />
            </LinearGradient>
          </View>
          <Text style={styles.heroTitle}>Zeba AI Studio</Text>
          <Text style={styles.heroSub}>
            5 powerful tools to discover, style,{'\n'}and shop your perfect look.
          </Text>
          {selectedGender ? (
            <View style={styles.genderPill}>
              <Text style={styles.genderPillText}>Styled for {selectedGender}</Text>
            </View>
          ) : null}
        </View>
      </Animated.View>

      {/* Pro upgrade prompt (if not pro) */}
      {!isPro && (
        <Animated.View
          entering={FadeInDown.delay(180).duration(400).easing(Easing.out(Easing.cubic))}
        >
          <Pressable
            style={styles.proCard}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
              track('paywall_viewed', { source: 'ai_hub' });
              router.push('/paywall' as any);
            }}
          >
            <LinearGradient
              colors={[colors.metallic.gold + '15', colors.accent.gradient2 + '10']}
              style={StyleSheet.absoluteFillObject}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            />
            <Crown size={18} color={colors.metallic.gold} weight="fill" />
            <View style={styles.proCardText}>
              <Text style={styles.proCardTitle}>Unlock Zeba Pro</Text>
              <Text style={styles.proCardSub}>Unlimited try-ons · All AI features</Text>
            </View>
            <View style={styles.proCardArrow}>
              <Text style={styles.proCardArrowText}>→</Text>
            </View>
          </Pressable>
        </Animated.View>
      )}

      {/* Feature Grid */}
      <Animated.View
        entering={FadeInDown.delay(240).duration(400).easing(Easing.out(Easing.cubic))}
      >
        <Text style={styles.sectionTitle}>Your AI Tools</Text>
      </Animated.View>

      <View style={styles.grid}>
        {AI_FEATURES.map((card, i) => (
          <FeatureCard key={card.id} card={card} index={i} />
        ))}
      </View>

      {/* Quick tips */}
      <Animated.View
        entering={FadeInUp.delay(500).duration(400).easing(Easing.out(Easing.cubic))}
        style={styles.tipsCard}
      >
        <Text style={styles.tipsTitle}>💡 Pro Tip</Text>
        <Text style={styles.tipsBody}>
          Screenshot any outfit from Instagram, TikTok, or Pinterest and use Virtual Try-On to see it on yourself in seconds.
        </Text>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  content: {
    paddingHorizontal: 20,
    gap: 20,
  },
  heroCard: {
    borderRadius: radius['2xl'],
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.accent.primary + '20',
    backgroundColor: colors.bg.secondary,
    padding: 24,
    position: 'relative',
  },
  heroContent: {
    gap: 8,
  },
  heroIconWrap: {
    marginBottom: 8,
  },
  heroIconGrad: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  heroTitle: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    fontSize: 28,
    color: colors.text.primary,
    letterSpacing: 0.2,
  },
  heroSub: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 22,
  },
  genderPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accent.muted,
    borderWidth: 1,
    borderColor: colors.accent.primary + '30',
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginTop: 4,
  },
  genderPillText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 11,
    color: colors.accent.primary,
    letterSpacing: 0.3,
  },
  proCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radius.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.metallic.gold + '30',
    backgroundColor: colors.bg.secondary,
    overflow: 'hidden',
  },
  proCardText: { flex: 1 },
  proCardTitle: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 14,
    color: colors.text.primary,
  },
  proCardSub: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  proCardArrow: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.metallic.gold + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  proCardArrowText: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 14,
    color: colors.metallic.gold,
  },
  sectionTitle: {
    ...typography.headlineMedium,
    color: colors.text.primary,
    marginBottom: -8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  featureCard: {
    width: CARD_W,
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    padding: 18,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.card.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    position: 'relative',
    overflow: 'hidden',
  },
  featureIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  featureTitle: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 14,
    color: colors.text.primary,
    lineHeight: 18,
  },
  featureSub: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 11,
    color: colors.text.tertiary,
    lineHeight: 15,
  },
  cardBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.accent.muted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  proBadge: {
    backgroundColor: colors.metallic.gold + '18',
  },
  cardBadgeText: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 9,
    color: colors.accent.primary,
    letterSpacing: 0.5,
  },
  tipsCard: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.card.border,
    gap: 8,
  },
  tipsTitle: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 13,
    color: colors.text.primary,
  },
  tipsBody: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: colors.text.secondary,
    lineHeight: 20,
  },
});
