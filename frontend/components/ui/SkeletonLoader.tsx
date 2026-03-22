// components/ui/SkeletonLoader.tsx - Production-ready skeleton loader
import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { colors } from '../../theme/colors';
import { radius } from '../../theme/spacing';

interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  style?: any;
}

export function Skeleton({ width = '100%', height = 20, borderRadius = radius.md, style }: SkeletonProps) {
  const animValue = useSharedValue(0);

  useEffect(() => {
    animValue.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(animValue.value, [0, 1], [0.3, 0.6]),
  }));

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width,
          height,
          borderRadius,
        },
        animatedStyle,
        style,
      ]}
    />
  );
}

// Predefined skeleton layouts for common UI patterns

export function ProfileHeaderSkeleton() {
  return (
    <View style={styles.profileHeader}>
      <Skeleton width={76} height={76} borderRadius={38} style={styles.avatar} />
      <Skeleton width={150} height={24} borderRadius={12} style={styles.spacing} />
      <Skeleton width={100} height={14} borderRadius={7} />
    </View>
  );
}

export function StatsSkeleton() {
  return (
    <View style={styles.statsContainer}>
      {[1, 2, 3].map((i) => (
        <View key={i} style={styles.statItem}>
          <Skeleton width={40} height={28} borderRadius={14} style={styles.spacing} />
          <Skeleton width={60} height={12} borderRadius={6} />
        </View>
      ))}
    </View>
  );
}

export function CardSkeleton({ count = 1 }: { count?: number }) {
  const skeletons = new Array(count);
  for (let i = 0; i < count; i++) {
    skeletons[i] = (
      <View key={i} style={styles.card}>
        <Skeleton width="100%" height={140} borderRadius={radius.xl} style={styles.spacing} />
        <Skeleton width="80%" height={16} borderRadius={8} style={styles.spacing} />
        <Skeleton width="60%" height={12} borderRadius={6} />
      </View>
    );
  }

  return <>{skeletons}</>;
}

export function ListItemSkeleton({ count = 3 }: { count?: number }) {
  const skeletons = new Array(count);
  for (let i = 0; i < count; i++) {
    skeletons[i] = (
      <View key={i} style={styles.listItem}>
        <Skeleton width={48} height={48} borderRadius={16} />
        <View style={styles.listItemContent}>
          <Skeleton width="70%" height={16} borderRadius={8} style={styles.spacing} />
          <Skeleton width="50%" height={12} borderRadius={6} />
        </View>
      </View>
    );
  }

  return <>{skeletons}</>;
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: colors.bg.secondary,
  },
  profileHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatar: {
    marginBottom: 12,
  },
  spacing: {
    marginBottom: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    paddingHorizontal: 8,
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    marginBottom: 28,
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  statItem: {
    alignItems: 'center',
  },
  card: {
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  listItemContent: {
    flex: 1,
    marginLeft: 14,
  },
});
