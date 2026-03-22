// components/ui/GlassChip.tsx
import React from 'react';
import { StyleSheet, Pressable, Text, ViewStyle, StyleProp, View } from 'react-native';
import { BlurView } from 'expo-blur';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { springs } from '../../animations/springs';

interface GlassChipProps {
  label: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  selected?: boolean;
  icon?: React.ReactNode;
  variant?: 'default' | 'rose' | 'teal' | 'gold';
  size?: 'small' | 'medium';
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const GlassChip: React.FC<GlassChipProps> = React.memo(({
  label,
  onPress,
  style,
  selected = false,
  icon,
  variant = 'default',
  size = 'medium',
}) => {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (onPress) {
      scale.value = withSpring(0.95, springs.snappy);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, springs.smooth);
  };

  const getVariantColors = () => {
    if (!selected) {
      return {
        bg: colors.glass.bg,
        border: colors.glass.border,
        text: colors.text.secondary,
      };
    }
    switch (variant) {
      case 'rose':
        return {
          bg: colors.direction.westernToDesi.bg,
          border: colors.accent.primary,
          text: colors.direction.westernToDesi.text,
        };
      case 'teal':
        return {
          bg: colors.direction.desiToWestern.bg,
          border: colors.semantic.success,
          text: colors.direction.desiToWestern.text,
        };
      case 'gold':
        return {
          bg: colors.direction.fusion.bg,
          border: colors.metallic.gold,
          text: colors.direction.fusion.text,
        };
      default:
        return {
          bg: colors.accent.muted,
          border: colors.accent.primary,
          text: colors.accent.secondary,
        };
    }
  };

  const variantColors = getVariantColors();

  return (
    <AnimatedPressable
      style={[
        styles.container,
        size === 'small' && styles.small,
        { backgroundColor: variantColors.bg, borderColor: variantColors.border },
        animatedStyle,
        style,
      ]}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={!onPress}
    >
      {icon && <View style={styles.iconContainer}>{icon}</View>}
      <Text
        style={[
          size === 'small' ? styles.labelSmall : styles.label,
          { color: variantColors.text },
        ]}
      >
        {label}
      </Text>
    </AnimatedPressable>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: radius.full,
    borderWidth: 1,
    gap: 6,
  },
  small: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  iconContainer: {
    marginRight: 2,
  },
  label: {
    ...typography.labelLarge,
  },
  labelSmall: {
    ...typography.bodySmall,
  },
});
