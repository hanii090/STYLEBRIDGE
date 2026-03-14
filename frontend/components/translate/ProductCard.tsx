// components/translate/ProductCard.tsx - Three-tier product matching card
import React from 'react';
import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import { openShopUrl } from '../../services/api';
import Animated, {
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import {
  Sparkle,
  Star,
  ArrowRight,
  ShoppingBagIcon as Bag,
  Check as CheckCircle,
  TShirt,
  CheckIcon,
} from '../../icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius, spacing } from '../../theme/spacing';
import { springs } from '../../animations/springs';
import type { ProductMatch } from '../../store/useStore';

interface ProductCardProps {
  product: ProductMatch;
  index?: number;
  onTryOn?: (product: ProductMatch) => void;
}

const TIER_CONFIG = {
  exact: {
    icon: CheckIcon,
    label: 'Exact Item Found',
    labelColor: colors.semantic.success,
    badgeBg: colors.semantic.success + '20',
    borderColor: colors.semantic.success + '40',
    accentColor: colors.semantic.success,
  },
  closest: {
    icon: Sparkle,
    label: 'Closest Match',
    labelColor: colors.accent.primary,
    badgeBg: colors.accent.muted,
    borderColor: colors.accent.primary + '40',
    accentColor: colors.accent.primary,
  },
  alternative: {
    icon: Star,
    label: 'Similar Vibe',
    labelColor: colors.metallic.gold,
    badgeBg: colors.metallic.gold + '15',
    borderColor: colors.metallic.gold + '40',
    accentColor: colors.metallic.gold,
  },
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const ProductCard: React.FC<ProductCardProps> = ({ product, index = 0, onTryOn }) => {
  const scale = useSharedValue(1);
  const config = TIER_CONFIG[product.matchTier];
  const TierIcon = config.icon;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handleShop = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    openShopUrl(product.shopUrl, {
      productId: product.id,
      brandId: (product.brand || '').toLowerCase().replace(/\s+/g, '_'),
      productName: product.name,
    });
  };

  const handleTryOn = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onTryOn?.(product);
  };

  return (
    <Animated.View entering={FadeInUp.delay(index * 80).duration(320).easing(Easing.out(Easing.cubic))}>
      <AnimatedPressable
        style={[styles.card, { borderColor: config.borderColor }, animatedStyle]}
        onPress={handleShop}
        onPressIn={() => { scale.value = withSpring(0.97, springs.snappy); }}
        onPressOut={() => { scale.value = withSpring(1, springs.smooth); }}
      >
        {/* Tier badge */}
        <View style={[styles.tierBadge, { backgroundColor: config.badgeBg }]}>
          <TierIcon size={12} color={config.labelColor} weight="fill" />
          <Text style={[styles.tierLabel, { color: config.labelColor }]}>{config.label}</Text>
        </View>

        <View style={styles.body}>
          {/* Image */}
          <View style={styles.imageContainer}>
            {product.imageUrl ? (
              <Image source={{ uri: product.imageUrl }} style={styles.image} resizeMode="cover" />
            ) : (
              <View style={[styles.imagePlaceholder, { backgroundColor: product.color + '18' }]}>
                <Text style={[styles.brandInitial, { color: product.color }]}>
                  {(product.brand || 'S').charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            {product.inCloset && (
              <View style={styles.inClosetBadge}>
                <TShirt size={10} color="#FFF" weight="bold" />
              </View>
            )}
          </View>

          {/* Info */}
          <View style={styles.info}>
            <Text style={styles.brand}>{product.brand}</Text>
            <Text style={styles.name} numberOfLines={2}>{product.name}</Text>
            <Text style={[styles.price, { color: config.accentColor }]}>{product.price}</Text>
            {product.matchReason && (
              <Text style={styles.reason} numberOfLines={2}>{product.matchReason}</Text>
            )}
            {product.inCloset && (
              <View style={styles.inClosetRow}>
                <CheckCircle size={12} color={colors.semantic.success} weight="fill" />
                <Text style={styles.inClosetText}>In your closet</Text>
              </View>
            )}
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <Pressable
            style={[styles.shopBtn, { backgroundColor: config.accentColor }]}
            onPress={handleShop}
          >
            <Bag size={14} color="#FFF" />
            <Text style={styles.shopBtnText}>Shop</Text>
            <ArrowRight size={12} color="#FFF" />
          </Pressable>
          {onTryOn && (
            <Pressable style={styles.tryOnBtn} onPress={handleTryOn}>
              <Text style={styles.tryOnText}>Try On</Text>
            </Pressable>
          )}
        </View>
      </AnimatedPressable>
    </Animated.View>
  );
};

// Compact alternative card for horizontal scroll rows
export const ProductCardCompact: React.FC<{ product: ProductMatch; onPress?: () => void }> = ({
  product,
  onPress,
}) => {
  const config = TIER_CONFIG[product.matchTier];

  return (
    <Pressable
      style={[styles.compactCard, { borderColor: config.borderColor }]}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.();
        openShopUrl(product.shopUrl);
      }}
    >
      {product.imageUrl ? (
        <Image source={{ uri: product.imageUrl }} style={styles.compactImage} resizeMode="cover" />
      ) : (
        <View style={[styles.compactImage, { backgroundColor: product.color + '18' }]}>
          <Text style={[styles.brandInitial, { color: product.color, fontSize: 20 }]}>
            {(product.brand || 'S').charAt(0).toUpperCase()}
          </Text>
        </View>
      )}
      <View style={styles.compactInfo}>
        <Text style={styles.compactBrand}>{product.brand}</Text>
        <Text style={[styles.compactPrice, { color: config.accentColor }]}>{product.price}</Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 12,
  },
  tierBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.04)',
  },
  tierLabel: {
    ...typography.labelSmall,
    fontFamily: 'DMSans_600SemiBold',
  },
  body: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
  },
  imageContainer: {
    position: 'relative',
  },
  image: {
    width: 80,
    height: 100,
    borderRadius: radius.md,
  },
  imagePlaceholder: {
    width: 80,
    height: 100,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandInitial: {
    fontSize: 28,
    fontFamily: 'DMSans_700Bold',
    letterSpacing: -0.5,
  },
  inClosetBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.semantic.success,
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    gap: 3,
  },
  brand: {
    ...typography.labelSmall,
    color: colors.text.tertiary,
    textTransform: 'uppercase',
  },
  name: {
    ...typography.headlineSmall,
    color: colors.text.primary,
  },
  price: {
    ...typography.headlineMedium,
    marginTop: 2,
  },
  reason: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
    lineHeight: 16,
    marginTop: 4,
  },
  inClosetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  inClosetText: {
    ...typography.bodySmall,
    color: colors.semantic.success,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  shopBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.lg,
  },
  shopBtnText: {
    ...typography.labelLarge,
    color: '#FFF',
  },
  tryOnBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.glass.border,
    justifyContent: 'center',
  },
  tryOnText: {
    ...typography.labelLarge,
    color: colors.text.secondary,
  },
  compactCard: {
    width: 100,
    borderRadius: radius.lg,
    borderWidth: 1,
    backgroundColor: colors.card.bg,
    overflow: 'hidden',
  },
  compactImage: {
    width: '100%',
    height: 90,
    justifyContent: 'center',
    alignItems: 'center',
  },
  compactInfo: {
    padding: 8,
    gap: 2,
  },
  compactBrand: {
    ...typography.caption,
    color: colors.text.tertiary,
  },
  compactPrice: {
    ...typography.labelLarge,
  },
});
