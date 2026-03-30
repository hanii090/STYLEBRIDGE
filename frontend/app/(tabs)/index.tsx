// app/(tabs)/index.tsx — Personalized Home Dashboard
import React, { useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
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
  Sparkle, Crown, Heart, Compass,
  Palette, TShirt, Star,
  ChatIcon as ChatCircleDots,
  ArrowRight,
} from '../../icons';
import { colors } from '../../theme/colors';
import { typography, fonts } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { useStore } from '../../store/useStore';
import { usePurchases } from '../../hooks/usePurchases';
import { track } from '../../services/analytics';
import { getOnboardingQuiz } from '../../services/storage';

const { width: SCREEN_W } = Dimensions.get('window');
const LOOK_SIZE = 88;

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

interface QuickAction {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<any>;
  iconBg: string;
  iconColor: string;
  route: string;
  gradient?: readonly [string, string];
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    id: 'tryon',
    title: 'Try On',
    subtitle: 'Screenshot → You',
    icon: TShirt,
    iconBg: colors.semantic.success + '22',
    iconColor: colors.semantic.success,
    route: '/tryon',
    gradient: [colors.accent.gradient1, colors.accent.gradient2],
  },
  {
    id: 'explore',
    title: 'Explore',
    subtitle: 'Latest Pakistani fashion',
    icon: Compass,
    iconBg: colors.accent.muted,
    iconColor: colors.accent.primary,
    route: '/explore',
  },
  {
    id: 'outfit_gen',
    title: 'Style Me',
    subtitle: 'AI-generated outfits',
    icon: Sparkle,
    iconBg: colors.metallic.gold + '20',
    iconColor: colors.metallic.gold,
    route: '/outfits/generate',
  },
  {
    id: 'color_analysis',
    title: 'Colours',
    subtitle: 'Discover your season',
    icon: Palette,
    iconBg: colors.metallic.rose + '20',
    iconColor: colors.metallic.rose,
    route: '/profile/color-analysis',
  },
];

// Animated background orb
function FloatOrb({ size, top, right, delay }: { size: number; top: number; right: number; delay: number }) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(delay, withRepeat(
      withSequence(
        withTiming(-12, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    ));
  }, []);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View
      style={[{
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.accent.primary,
        opacity: 0.06,
        top,
        right,
      }, style]}
    />
  );
}

function QuickActionCard({ action, index }: { action: QuickAction; index: number }) {
  const scale = useSharedValue(1);
  const router = useRouter();
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    scale.value = withSequence(
      withSpring(0.94, { damping: 10 }),
      withSpring(1, { damping: 8 }),
    );
    track('ai_feature_used', { feature: action.id, source: 'home_dashboard' });
    router.push(action.route as any);
  };

  const isHighlighted = action.id === 'tryon';

  return (
    <Animated.View
      entering={FadeInDown.delay(300 + index * 70).duration(380).easing(Easing.out(Easing.cubic))}
      style={[styles.actionWrapper, animStyle]}
    >
      <Pressable style={styles.actionCard} onPress={handlePress} accessibilityRole="button">
        {isHighlighted && (
          <LinearGradient
            colors={[colors.accent.gradient1 + '18', colors.accent.gradient2 + '10']}
            style={StyleSheet.absoluteFillObject}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          />
        )}
        <View style={[styles.actionIcon, { backgroundColor: action.iconBg }]}>
          <action.icon size={22} color={action.iconColor} weight="duotone" />
        </View>
        <Text style={styles.actionTitle}>{action.title}</Text>
        <Text style={styles.actionSub}>{action.subtitle}</Text>
        {isHighlighted && (
          <View style={styles.actionHighlightDot} />
        )}
      </Pressable>
    </Animated.View>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { currentUser, savedLooks, selectedGender } = useStore();
  const { isPro, freeRemaining, creditBalance } = usePurchases();
  const quiz = getOnboardingQuiz();
  const hasAnimated = useRef(false);
  const entering = hasAnimated.current ? undefined : FadeInDown.delay(80).duration(500).easing(Easing.out(Easing.cubic));
  if (!hasAnimated.current) hasAnimated.current = true;

  const TAB_BAR_HEIGHT = 88;
  const displayName = currentUser?.name?.split(' ')[0] || 'there';
  const gender = selectedGender || quiz?.gender || '';
  const greeting = getGreeting();

  useEffect(() => {
    track('screen_view', { screen: 'home_dashboard' });
  }, []);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingTop: insets.top + 10, paddingBottom: insets.bottom + TAB_BAR_HEIGHT + 24 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Floating orbs for depth */}
      <FloatOrb size={180} top={-40} right={-50} delay={0} />
      <FloatOrb size={120} top={160} right={20} delay={1200} />

      {/* Header */}
      <Animated.View entering={entering} style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.greeting}>{greeting}</Text>
          <Text style={styles.headerName}>{displayName} 👋</Text>
          {gender ? (
            <View style={styles.genderChip}>
              <Text style={styles.genderChipText}>{gender}</Text>
            </View>
          ) : null}
        </View>
        <Pressable
          style={styles.proBtn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            track('paywall_viewed', { source: 'home_header' });
            router.push('/paywall' as any);
          }}
        >
          <LinearGradient
            colors={isPro
              ? [colors.metallic.gold + '20', colors.metallic.gold + '10']
              : [colors.accent.gradient1, colors.accent.gradient2]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.proBtnGrad}
          >
            <Crown size={12} color={isPro ? colors.metallic.gold : '#FFF'} weight="fill" />
            <Text style={[styles.proBtnText, isPro && { color: colors.metallic.gold }]}>
              {isPro ? 'PRO' : freeRemaining + creditBalance > 0 ? `${freeRemaining + creditBalance} left` : 'Go Pro'}
            </Text>
          </LinearGradient>
        </Pressable>
      </Animated.View>

      {/* Hero Try-On CTA */}
      <Animated.View
        entering={FadeInDown.delay(160).duration(480).easing(Easing.out(Easing.cubic))}
      >
        <Pressable
          style={styles.heroCta}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
            track('ai_feature_used', { feature: 'tryon', source: 'hero_cta' });
            router.push('/tryon' as any);
          }}
        >
          <LinearGradient
            colors={[colors.accent.gradient1, colors.accent.gradient2]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.heroCtaGrad}
          >
            <View style={styles.heroCtaIcon}>
              <TShirt size={24} color="#FFF" weight="fill" />
            </View>
            <View style={styles.heroCtaText}>
              <Text style={styles.heroCtaTitle}>Virtual Try-On</Text>
              <Text style={styles.heroCtaSub}>Screenshot any outfit → wear it instantly</Text>
            </View>
            <ArrowRight size={20} color="#FFF" weight="bold" />
          </LinearGradient>
        </Pressable>
      </Animated.View>

      {/* Quick Actions Grid */}
      <Animated.View entering={FadeInDown.delay(220).duration(380).easing(Easing.out(Easing.cubic))}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
      </Animated.View>

      <View style={styles.actionsGrid}>
        {QUICK_ACTIONS.map((action, i) => (
          <QuickActionCard key={action.id} action={action} index={i} />
        ))}
      </View>

      {/* Recent Looks */}
      {savedLooks.length > 0 && (
        <Animated.View
          entering={FadeInUp.delay(460).duration(400).easing(Easing.out(Easing.cubic))}
        >
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Recent Looks</Text>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                router.push('/wardrobe' as any);
              }}
            >
              <Text style={styles.seeAll}>See all</Text>
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.looksScroll}
          >
            {savedLooks.slice(0, 8).map((look, idx) => (
              <Animated.View
                key={look.id}
                entering={FadeInUp.delay(500 + idx * 40).duration(300).easing(Easing.out(Easing.cubic))}
              >
                <Pressable
                  style={styles.lookThumb}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                    router.push('/wardrobe' as any);
                  }}
                >
                  <Image
                    source={{ uri: look.fileUri || `data:image/jpeg;base64,${look.imageBase64}` }}
                    style={styles.lookThumbImg}
                    resizeMode="cover"
                  />
                  <LinearGradient
                    colors={['transparent', 'rgba(0,0,0,0.3)']}
                    style={styles.lookThumbGrad}
                  />
                </Pressable>
              </Animated.View>
            ))}

            {/* Add more look button */}
            <Pressable
              style={styles.addLookBtn}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                router.push('/tryon' as any);
              }}
            >
              <TShirt size={20} color={colors.accent.primary} weight="duotone" />
              <Text style={styles.addLookText}>New</Text>
            </Pressable>
          </ScrollView>
        </Animated.View>
      )}

      {/* Style Profile card (if quiz completed) */}
      {quiz?.gender && (
        <Animated.View
          entering={FadeInUp.delay(540).duration(400).easing(Easing.out(Easing.cubic))}
          style={styles.styleCard}
        >
          <View style={styles.styleCardHeader}>
            <Star size={16} color={colors.accent.primary} weight="fill" />
            <Text style={styles.styleCardTitle}>Your Style Profile</Text>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                router.push('/onboarding/quiz' as any);
              }}
            >
              <Text style={styles.styleEditBtn}>Edit</Text>
            </Pressable>
          </View>
          <View style={styles.styleChipsRow}>
            {quiz.aesthetics.slice(0, 4).map((a: string) => (
              <View key={a} style={styles.styleChip}>
                <Text style={styles.styleChipText}>{a}</Text>
              </View>
            ))}
            {quiz.occasions.slice(0, 2).map((o: string) => (
              <View key={o} style={[styles.styleChip, styles.styleChipAlt]}>
                <Text style={[styles.styleChipText, { color: colors.text.secondary }]}>{o}</Text>
              </View>
            ))}
          </View>
        </Animated.View>
      )}

      {/* Explore Fashion CTA */}
      <Animated.View
        entering={FadeInUp.delay(600).duration(400).easing(Easing.out(Easing.cubic))}
      >
        <Pressable
          style={styles.exploreCta}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            router.push('/explore' as any);
          }}
        >
          <View style={styles.exploreCtaContent}>
            <Compass size={20} color={colors.accent.primary} weight="duotone" />
            <View style={{ flex: 1 }}>
              <Text style={styles.exploreCtaTitle}>Explore Pakistani Fashion</Text>
              <Text style={styles.exploreCtaSub}>
                {gender ? `${gender}'s styles · ` : ''}Latest looks & brands
              </Text>
            </View>
            <ArrowRight size={18} color={colors.accent.primary} weight="bold" />
          </View>
        </Pressable>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 20,
    overflow: 'visible',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  headerLeft: {
    flex: 1,
    gap: 2,
  },
  greeting: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: colors.text.tertiary,
    letterSpacing: 0.3,
  },
  headerName: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    fontSize: 26,
    color: colors.text.primary,
    lineHeight: 30,
  },
  genderChip: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accent.muted,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: colors.accent.primary + '25',
    marginTop: 2,
  },
  genderChipText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 10,
    color: colors.accent.primary,
    letterSpacing: 0.3,
  },
  proBtn: {
    borderRadius: radius.full,
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
    marginTop: 4,
  },
  proBtnGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  proBtnText: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 11,
    color: '#FFF',
    letterSpacing: 0.5,
  },
  heroCta: {
    borderRadius: radius['2xl'],
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  heroCtaGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 20,
    paddingHorizontal: 20,
  },
  heroCtaIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  heroCtaText: { flex: 1 },
  heroCtaTitle: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 16,
    color: '#FFF',
    letterSpacing: 0.2,
  },
  heroCtaSub: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 2,
  },
  sectionTitle: {
    ...typography.headlineMedium,
    color: colors.text.primary,
    marginBottom: -8,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: -8,
  },
  seeAll: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 13,
    color: colors.accent.primary,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionWrapper: {
    width: (SCREEN_W - 52) / 2,
  },
  actionCard: {
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.card.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionTitle: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 14,
    color: colors.text.primary,
  },
  actionSub: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 11,
    color: colors.text.tertiary,
    lineHeight: 15,
  },
  actionHighlightDot: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.accent.primary,
    opacity: 0.6,
  },
  looksScroll: {
    gap: 10,
    paddingRight: 20,
  },
  lookThumb: {
    width: LOOK_SIZE,
    height: LOOK_SIZE * 1.4,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.bg.tertiary,
    position: 'relative',
  },
  lookThumbImg: {
    width: '100%',
    height: '100%',
  },
  lookThumbGrad: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 36,
  },
  addLookBtn: {
    width: LOOK_SIZE,
    height: LOOK_SIZE * 1.4,
    borderRadius: radius.lg,
    backgroundColor: colors.bg.secondary,
    borderWidth: 1.5,
    borderColor: colors.card.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  addLookText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 11,
    color: colors.accent.primary,
  },
  styleCard: {
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.card.border,
    gap: 12,
  },
  styleCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  styleCardTitle: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 14,
    color: colors.text.primary,
    flex: 1,
  },
  styleEditBtn: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 13,
    color: colors.accent.primary,
  },
  styleChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  styleChip: {
    backgroundColor: colors.accent.muted,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: colors.accent.primary + '20',
  },
  styleChipAlt: {
    backgroundColor: colors.bg.secondary,
    borderColor: colors.card.border,
  },
  styleChipText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 11,
    color: colors.accent.primary,
  },
  exploreCta: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.card.border,
    overflow: 'hidden',
  },
  exploreCtaContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
  },
  exploreCtaTitle: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 14,
    color: colors.text.primary,
  },
  exploreCtaSub: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: 2,
  },
});
