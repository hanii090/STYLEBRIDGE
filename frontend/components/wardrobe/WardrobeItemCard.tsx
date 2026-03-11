// components/wardrobe/WardrobeItemCard.tsx
import React from 'react';
import { View, Text, Image, StyleSheet, Pressable } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Check, Heart, BookmarkIcon as BookmarkSimple } from '../../icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius, spacing } from '../../theme/spacing';
import { springs } from '../../animations/springs';
import type { WardrobeItem } from '../../store/useStore';

interface WardrobeItemCardProps {
  item: WardrobeItem;
  selected?: boolean;
  onPress: (id: string) => void;
  onLongPress?: (id: string) => void;
  onWishlistToggle?: (id: string) => void;
  cardWidth?: number;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const WardrobeItemCard: React.FC<WardrobeItemCardProps> = ({
  item,
  selected = false,
  onPress,
  onLongPress,
  onWishlistToggle,
  cardWidth,
}) => {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.95, springs.snappy);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, springs.bouncy);
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress(item.id);
  };

  const handleLongPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onLongPress?.(item.id);
  };

  const handleWishlist = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onWishlistToggle?.(item.id);
  };

  const swatchColor = item.primary_color || item.color || '#D8D2C2';

  return (
    <AnimatedPressable
      style={[
        styles.container,
        cardWidth ? { width: cardWidth } : undefined,
        selected && styles.containerSelected,
        item.is_wishlist && styles.containerWishlist,
        animatedStyle,
      ]}
      onPress={handlePress}
      onLongPress={handleLongPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
    >
      {/* Image */}
      {item.image ? (
        <Image source={{ uri: item.image }} style={styles.image} resizeMode="cover" />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder, { backgroundColor: swatchColor + '40' }]}>
          <View style={[styles.swatchDot, { backgroundColor: swatchColor }]} />
        </View>
      )}

      {/* Color swatch corner dot */}
      <View style={[styles.colorDot, { backgroundColor: swatchColor }]} />

      {/* Selected check */}
      {selected && (
        <View style={styles.checkBadge}>
          <Check size={12} color={colors.text.inverse} weight="bold" />
        </View>
      )}

      {/* Wishlist badge */}
      {item.is_wishlist && (
        <View style={styles.wishlistBadge}>
          <BookmarkSimple size={10} color={colors.metallic.gold} weight="fill" />
        </View>
      )}

      {/* Wishlist toggle */}
      {onWishlistToggle && (
        <Pressable style={styles.heartButton} onPress={handleWishlist}>
          <Heart
            size={14}
            color={item.is_wishlist ? colors.accent.primary : colors.text.tertiary}
            weight={item.is_wishlist ? 'fill' : 'regular'}
          />
        </Pressable>
      )}

      {/* Info */}
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.category} numberOfLines={1}>
          {item.subcategory || item.category}
        </Text>
      </View>
    </AnimatedPressable>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 140,
    borderRadius: radius.lg,
    backgroundColor: colors.card.bg,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
    shadowColor: colors.card.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 2,
  },
  containerSelected: {
    borderColor: colors.accent.primary,
  },
  containerWishlist: {
    borderStyle: 'dashed',
    borderColor: colors.metallic.gold,
  },
  image: {
    width: '100%',
    height: 160,
  },
  imagePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  swatchDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    opacity: 0.8,
  },
  colorDot: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.8)',
  },
  checkBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accent.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  wishlistBadge: {
    position: 'absolute',
    bottom: 36,
    right: 6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.card.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heartButton: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {
    padding: spacing.sm,
    paddingTop: 6,
  },
  name: {
    ...typography.bodySmall,
    color: colors.text.primary,
    fontWeight: '500',
  },
  category: {
    ...typography.caption,
    color: colors.text.tertiary,
    marginTop: 1,
  },
});
