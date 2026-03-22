// components/ui/OutfitCard.tsx - Outfit image card
import React, { useState } from 'react';
import {
  StyleSheet,
  Pressable,
  View,
  Text,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Heart } from '../../icons';
import { ShimmerLoader } from './ShimmerLoader';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius, spacing } from '../../theme/spacing';
import { DirectionTag } from './DirectionTag';

interface OutfitCardProps {
  id: string;
  title: string;
  image: string;
  direction: 'westernToDesi' | 'desiToWestern' | 'fusion';
  onPress?: () => void;
  likes?: number;
  size?: 'small' | 'medium' | 'large';
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const OutfitCard: React.FC<OutfitCardProps> = React.memo(function OutfitCard({
  id,
  title,
  image,
  direction,
  onPress,
  likes,
  size = 'medium',
}) {
  const scale = useSharedValue(1);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (onPress) {
      scale.value = withSpring(0.97, { damping: 18, stiffness: 250, mass: 0.8 });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 22, stiffness: 180 });
  };

  const getHeight = () => {
    switch (size) {
      case 'small':
        return 160;
      case 'large':
        return 280;
      default:
        return 220;
    }
  };

  return (
    <AnimatedPressable
      style={[
        styles.container,
        { height: getHeight() },
        animatedStyle,
      ]}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={!onPress}
    >
      {isLoading && (
        <ShimmerLoader
          width="100%"
          height={getHeight()}
          borderRadius={radius.xl}
          style={StyleSheet.absoluteFillObject}
        />
      )}
      {!hasError && image ? (
        <Image
          source={{ uri: image }}
          style={styles.image}
          resizeMode="cover"
          onLoadEnd={() => setIsLoading(false)}
          onError={() => {
            setIsLoading(false);
            setHasError(true);
          }}
        />
      ) : (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Image unavailable</Text>
        </View>
      )}
      <LinearGradient
        colors={['transparent', 'rgba(74, 73, 71, 0.8)']}
        style={styles.overlay}
      >
        <View style={styles.tagRow}>
          <DirectionTag direction={direction} size="small" />
          {likes !== undefined && (
            <View style={styles.likesContainer}>
              <Heart size={12} color={colors.text.inverse} weight="fill" />
              <Text style={styles.likesText}>{likes}</Text>
            </View>
          )}
        </View>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </LinearGradient>
    </AnimatedPressable>
  );
});

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: colors.bg.tertiary,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  loaderContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.bg.tertiary,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.bg.tertiary,
  },
  errorText: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
  },
  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.md,
    paddingTop: spacing['3xl'],
  },
  tagRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  likesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  likesText: {
    ...typography.caption,
    color: colors.text.inverse,
  },
  title: {
    ...typography.headlineSmall,
    color: colors.text.inverse,
  },
});
