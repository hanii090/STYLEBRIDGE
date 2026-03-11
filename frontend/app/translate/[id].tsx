// app/translate/[id].tsx - Translation result with warm design
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  Linking,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  CaretLeft,
  Heart,
  ShareNetwork,
  UserFocus,
  Lamp,
  ShoppingBag,
  ArrowRight,
} from 'phosphor-react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, radius } from '../../theme/spacing';
import { Card, Button, Chip, DirectionTag } from '../../components/ui';
import { useStore, Translation, ProductMatch } from '../../store/useStore';
import { demoTranslations } from '../../constants/demo-data';
import { ProductCard } from '../../components/translate/ProductCard';

export default function TranslationResultScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { currentTranslation, savedTranslations, saveTranslation, unsaveTranslation, setTryOnOutfit } = useStore();
  const [isSaved, setIsSaved] = useState(false);
  const [productMatches, setProductMatches] = useState<ProductMatch[]>([]);

  const translation = currentTranslation?.id === id
    ? currentTranslation
    : (demoTranslations.find((t: any) => t.id === id) as Translation | undefined) || demoTranslations[0];

  useEffect(() => {
    // Pull product_matches that were stored alongside the translation
    const stored = (currentTranslation as any)?.product_matches as ProductMatch[] | undefined;
    if (stored && stored.length > 0) {
      setProductMatches(stored);
    }
  }, [currentTranslation]);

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

  const handleTryOn = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setTryOnOutfit(translation as Translation);
    router.push('/tryon');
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
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable style={styles.backButton} onPress={handleBack}>
          <CaretLeft size={24} color={colors.text.primary} weight="bold" />
        </Pressable>
        <Text style={styles.headerTitle}>Translation</Text>
        <Pressable style={styles.saveButton} onPress={handleSave}>
          <Heart
            size={24}
            color={isSaved ? colors.accent.primary : colors.text.tertiary}
            weight={isSaved ? 'fill' : 'regular'}
          />
        </Pressable>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingBottom: 140 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Source Preview */}
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <View style={styles.sourcePreview}>
            <Image
              source={{ uri: translation.sourceImage }}
              style={styles.sourceImage}
              resizeMode="cover"
            />
            <View style={styles.sourceOverlay}>
              <DirectionTag direction={translation.direction as any} />
            </View>
          </View>
        </Animated.View>

        {/* Vibes */}
        <Animated.View
          entering={FadeInDown.delay(150).springify()}
          style={styles.vibesContainer}
        >
          {translation.vibes.map((vibe) => (
            <Chip key={vibe} label={vibe} size="small" />
          ))}
        </Animated.View>

        {/* Cultural Context */}
        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <Card variant="elevated" style={styles.contextCard}>
            <View style={styles.contextHeader}>
              <Lamp size={20} color={colors.accent.primary} weight="duotone" />
              <Text style={styles.contextLabel}>Cultural Context</Text>
            </View>
            <Text style={styles.contextText}>{translation.culturalContext}</Text>
          </Card>
        </Animated.View>

        {/* Products Section */}
        <Animated.View entering={FadeInDown.delay(250).springify()}>
          <Text style={styles.sectionTitle}>Your Translated Look</Text>
        </Animated.View>

        {/* 3-Tier Product Matches (from real catalogue) */}
        {productMatches.length > 0 ? (
          productMatches.map((match, index) => (
            <Animated.View
              key={match.id}
              entering={FadeInUp.delay(280 + index * 70).springify()}
            >
              <ProductCard
                product={match}
                index={index}
                onTryOn={() => { router.push('/tryon/setup'); }}
              />
            </Animated.View>
          ))
        ) : (
          /* Fallback: simple translated items list */
          translation.translatedItems.map((item: any, index: number) => (
            <Animated.View
              key={item.id}
              entering={FadeInUp.delay(300 + index * 80).springify()}
            >
              <Card variant="elevated" style={styles.productCard}>
                <View style={styles.productContent}>
                  <View style={[styles.colorSwatch, { backgroundColor: item.color }]} />
                  <View style={styles.productInfo}>
                    <Text style={styles.productName}>{item.name}</Text>
                    <Text style={styles.productBrand}>{item.brand}</Text>
                    <Chip label={item.occasion} size="small" />
                  </View>
                  <View style={styles.productAction}>
                    <Text style={styles.productPrice}>
                      {typeof item.price === 'number' && item.price < 1000
                        ? `£${item.price}`
                        : `£${Math.round((item.price || 0) * 0.0028)}`}
                    </Text>
                    {item.shopUrl ? (
                      <Pressable style={styles.shopLink} onPress={() => Linking.openURL(item.shopUrl)}>
                        <Text style={styles.shopText}>Shop</Text>
                        <ArrowRight size={14} color={colors.accent.primary} />
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              </Card>
            </Animated.View>
          ))
        )}
      </ScrollView>

      {/* Action Bar */}
      <Animated.View
        entering={FadeInUp.delay(500).springify()}
        style={[styles.actionBar, { paddingBottom: insets.bottom + 16 }]}
      >
        <Button
          title="Try On"
          variant="outline"
          onPress={handleTryOn}
          icon={<UserFocus size={18} color={colors.accent.primary} />}
          style={styles.actionButton}
        />
        <Button
          title="Share"
          variant="primary"
          onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
          icon={<ShareNetwork size={18} color={colors.text.inverse} />}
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
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    ...typography.headlineMedium,
    color: colors.text.primary,
  },
  saveButton: {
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
  errorText: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: 40,
  },
  sourcePreview: {
    width: '100%',
    height: 280,
    borderRadius: radius.xl,
    overflow: 'hidden',
    marginBottom: 16,
  },
  sourceImage: {
    width: '100%',
    height: '100%',
  },
  sourceOverlay: {
    position: 'absolute',
    bottom: 16,
    left: 16,
  },
  vibesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  contextCard: {
    marginBottom: 24,
    backgroundColor: colors.accent.muted,
  },
  contextHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  contextLabel: {
    ...typography.labelMedium,
    color: colors.accent.primary,
  },
  contextText: {
    ...typography.bodyMedium,
    color: colors.text.primary,
    lineHeight: 24,
  },
  sectionTitle: {
    ...typography.headlineLarge,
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
  colorSwatch: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 14,
  },
  productInfo: {
    flex: 1,
    gap: 4,
  },
  productName: {
    ...typography.headlineMedium,
    color: colors.text.primary,
  },
  productBrand: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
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
    paddingHorizontal: 20,
    paddingTop: 16,
    backgroundColor: colors.bg.primary,
    borderTopWidth: 1,
    borderTopColor: colors.card.border,
    gap: 12,
  },
  actionButton: {
    flex: 1,
  },
});
