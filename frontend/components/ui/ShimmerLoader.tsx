// components/ui/ShimmerLoader.tsx — Card-shaped skeletons with 60fps shimmer
import React, { useEffect } from 'react';
import { StyleSheet, View, ViewStyle, StyleProp } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { colors } from '../../theme/colors';
import { radius } from '../../theme/spacing';

interface ShimmerLoaderProps {
  width?: number | string;
  height?: number;
  style?: StyleProp<ViewStyle>;
  borderRadius?: number;
}

export const ShimmerLoader: React.FC<ShimmerLoaderProps> = ({
  width = '100%',
  height = 20,
  style,
  borderRadius = radius.md,
}) => {
  const shimmerX = useSharedValue(-400);

  useEffect(() => {
    shimmerX.value = withRepeat(
      withTiming(400, { duration: 1000, easing: Easing.linear }),
      -1, false
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmerX.value }],
  }));

  return (
    <View style={[styles.container, { width: width as any, height, borderRadius }, style]}>
      <Animated.View style={[styles.shimmer, animatedStyle]}>
        <LinearGradient
          colors={['transparent', 'rgba(255,255,255,0.22)', 'rgba(255,255,255,0.12)', 'transparent']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.gradient}
        />
      </Animated.View>
    </View>
  );
};

// ─── Card skeleton ─────────────────────────────────────────────────────────
export const ProductCardSkeleton: React.FC = () => (
  <View style={skeletonStyles.productCard}>
    <ShimmerLoader width={80} height={100} borderRadius={radius.md} style={skeletonStyles.productImage} />
    <View style={skeletonStyles.productBody}>
      <ShimmerLoader width={60} height={10} style={{ marginBottom: 8 }} />
      <ShimmerLoader width={140} height={14} style={{ marginBottom: 6 }} />
      <ShimmerLoader width={100} height={14} style={{ marginBottom: 12 }} />
      <ShimmerLoader width={48} height={20} borderRadius={radius.full} />
    </View>
  </View>
);

export const OutfitCardSkeleton: React.FC = () => (
  <View style={skeletonStyles.outfitCard}>
    <ShimmerLoader width="100%" height={180} borderRadius={radius.xl} style={{ marginBottom: 10 }} />
    <ShimmerLoader width={120} height={14} style={{ marginBottom: 6 }} />
    <ShimmerLoader width={80} height={11} />
  </View>
);

export const TranslationRowSkeleton: React.FC = () => (
  <View style={skeletonStyles.row}>
    <ShimmerLoader width={48} height={48} borderRadius={radius.md} />
    <View style={{ flex: 1, gap: 8 }}>
      <ShimmerLoader width="70%" height={14} />
      <ShimmerLoader width="40%" height={11} />
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: { backgroundColor: colors.bg.tertiary, overflow: 'hidden' },
  shimmer: { position: 'absolute', top: 0, bottom: 0, width: 280 },
  gradient: { flex: 1 },
});

const skeletonStyles = StyleSheet.create({
  productCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    padding: 12,
    marginBottom: 12,
  },
  productImage: { marginRight: 0 },
  productBody: { flex: 1, gap: 4, justifyContent: 'center' },
  outfitCard: { width: 160 },
  row: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    paddingVertical: 12,
  },
});
