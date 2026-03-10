// app/translate/[id].tsx - Translation result screen
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  CaretLeft,
  Heart,
  ShareNetwork,
  UserFocus,
  ImageSquare,
  Lamp,
  ShoppingBag,
  ArrowRight,
} from 'phosphor-react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, radius } from '../../theme/spacing';
import { GlassCard, GlassButton, GlassChip, DirectionTag } from '../../components/ui';
import { useStore, Translation } from '../../store/useStore';
import { demoTranslations } from '../../constants/demo-data';

export default function TranslationResultScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { currentTranslation, savedTranslations, saveTranslation, unsaveTranslation, setTryOnOutfit } = useStore();
  const [isSaved, setIsSaved] = useState(false);

  // Get translation from store or demo data
  const translation = currentTranslation?.id === id
    ? currentTranslation
    : (demoTranslations.find((t) => t.id === id) as Translation | undefined) || demoTranslations[0];

  useEffect(() => {
    setIsSaved(savedTranslations.some((t) => t.id === translation?.id));
  }, [savedTranslations, translation]);

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleSave = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (isSaved) {
      unsaveTranslation(translation.id);
    } else {
      saveTranslation(translation as Translation);
    }
    setIsSaved(!isSaved);
  };

  const handleShare = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // In a real app, implement share functionality
  };

  const handleTryOn = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setTryOnOutfit(translation as Translation);
    router.push('/tryon');
  };

  const handleShop = (productId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // In a real app, open affiliate link in browser
  };

  if (!translation) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Text style={styles.errorText}>Translation not found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[colors.bg.gradient1, colors.bg.gradient2]}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable style={styles.backButton} onPress={handleBack}>
          <CaretLeft size={24} color={colors.text.primary} weight="bold" />
        </Pressable>
        <Text style={styles.headerTitle}>Translation</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingBottom: 140 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Source Preview */}
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <View style={styles.sourcePreview}>
            <View style={styles.sourceImagePlaceholder}>
              <ImageSquare size={48} color={colors.text.tertiary} weight="thin" />
            </View>
            <LinearGradient
              colors={['transparent', 'rgba(10, 10, 15, 0.9)']}
              style={styles.sourceOverlay}
            >
              <View style={styles.sourceInfo}>
                <DirectionTag direction={translation.direction as any} />
                <Text style={styles.sourceLabel}>From Instagram</Text>
              </View>
            </LinearGradient>
          </View>
        </Animated.View>

        {/* Vibes */}
        <Animated.View
          entering={FadeInDown.delay(150).springify()}
          style={styles.vibesContainer}
        >
          {translation.vibes.map((vibe, index) => (
            <GlassChip key={vibe} label={vibe} size="small" />
          ))}
        </Animated.View>

        {/* Cultural Context Card */}
        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <GlassCard style={styles.contextCard}>
            <View style={styles.contextHeader}>
              <Lamp size={20} color={colors.metallic.gold} weight="duotone" />
              <Text style={styles.contextLabel}>Cultural Context</Text>
            </View>
            <Text style={styles.contextText}>{translation.culturalContext}</Text>
          </GlassCard>
        </Animated.View>

        {/* Translated Outfit Section */}
        <Animated.View entering={FadeInDown.delay(250).springify()}>
          <Text style={styles.sectionTitle}>Your Translated Look</Text>
        </Animated.View>

        {/* Product Cards */}
        {translation.translatedItems.map((item, index) => (
          <Animated.View
            key={item.id}
            entering={FadeInUp.delay(300 + index * 80).springify()}
          >
            <GlassCard style={styles.productCard} onPress={() => handleShop(item.id)}>
              <View style={styles.productContent}>
                {/* Color swatch */}
                <View style={styles.colorSwatchContainer}>
                  <View style={[styles.colorSwatch, { backgroundColor: item.color }]} />
                </View>

                {/* Product info */}
                <View style={styles.productInfo}>
                  <Text style={styles.productName}>{item.name}</Text>
                  <Text style={styles.productDetail}>{item.type}</Text>
                  <View style={styles.productTags}>
                    <GlassChip label={item.brand} size="small" />
                    <GlassChip label={item.occasion} size="small" />
                  </View>
                </View>

                {/* Price & action */}
                <View style={styles.productAction}>
                  <Text style={styles.productPrice}>₹{item.price.toLocaleString()}</Text>
                  <Pressable style={styles.shopLink}>
                    <Text style={styles.shopText}>Shop</Text>
                    <ArrowRight size={14} color={colors.accent.primary} />
                  </Pressable>
                </View>
              </View>
            </GlassCard>
          </Animated.View>
        ))}
      </ScrollView>

      {/* Action Bar */}
      <Animated.View
        entering={FadeInUp.delay(500).springify()}
        style={[styles.actionBar, { paddingBottom: insets.bottom + 16 }]}
      >
        <GlassButton
          title="Try On"
          variant="secondary"
          onPress={handleTryOn}
          icon={<UserFocus size={18} color={colors.text.primary} />}
          style={styles.actionButton}
        />
        <GlassButton
          title={isSaved ? "Saved" : "Save"}
          variant="secondary"
          onPress={handleSave}
          icon={
            <Heart
              size={18}
              color={isSaved ? colors.accent.primary : colors.text.primary}
              weight={isSaved ? 'fill' : 'regular'}
            />
          }
          style={styles.actionButton}
        />
        <GlassButton
          title="Share"
          variant="secondary"
          onPress={handleShare}
          icon={<ShareNetwork size={18} color={colors.text.primary} />}
          style={styles.actionButton}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.glass.bg,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.glass.border,
  },
  headerTitle: {
    ...typography.headlineMedium,
    color: colors.text.primary,
  },
  headerRight: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
  },
  errorText: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: 40,
  },
  sourcePreview: {
    width: '100%',
    height: 200,
    borderRadius: radius.xl,
    overflow: 'hidden',
    marginBottom: 16,
  },
  sourceImagePlaceholder: {
    flex: 1,
    backgroundColor: colors.bg.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sourceOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  sourceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sourceLabel: {
    ...typography.labelSmall,
    color: colors.text.tertiary,
  },
  vibesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  contextCard: {
    marginBottom: 24,
    backgroundColor: 'rgba(212, 168, 67, 0.05)',
    borderColor: 'rgba(212, 168, 67, 0.15)',
  },
  contextHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  contextLabel: {
    ...typography.labelMedium,
    color: colors.metallic.gold,
  },
  contextText: {
    ...typography.bodyMedium,
    color: colors.text.primary,
    lineHeight: 24,
  },
  sectionTitle: {
    ...typography.displaySmall,
    color: colors.text.primary,
    marginBottom: 16,
  },
  productCard: {
    marginBottom: 12,
  },
  productContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorSwatchContainer: {
    marginRight: 14,
  },
  colorSwatch: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: colors.metallic.gold,
  },
  productInfo: {
    flex: 1,
    gap: 4,
  },
  productName: {
    ...typography.headlineMedium,
    color: colors.text.primary,
  },
  productDetail: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
  },
  productTags: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  productAction: {
    alignItems: 'flex-end',
    gap: 6,
  },
  productPrice: {
    ...typography.headlineLarge,
    color: colors.text.primary,
  },
  shopLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  shopText: {
    ...typography.labelLarge,
    color: colors.accent.primary,
  },
  actionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    backgroundColor: 'rgba(10, 10, 15, 0.9)',
    borderTopWidth: 1,
    borderTopColor: colors.glass.border,
    gap: 12,
  },
  actionButton: {
    flex: 1,
  },
});
