// components/ui/GlassButton.tsx
import React from 'react';
import { StyleSheet, Pressable, Text, ViewStyle, StyleProp } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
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

interface GlassButtonProps {
  title?: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  icon?: React.ReactNode;
  accessibilityLabel?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const GlassButton: React.FC<GlassButtonProps> = ({
  title,
  onPress,
  style,
  variant = 'primary',
  disabled = false,
  icon,
  accessibilityLabel,
}) => {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const handlePressIn = () => {
    if (!disabled) {
      scale.value = withSpring(0.96, springs.snappy);
      opacity.value = withSpring(0.9, springs.snappy);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, springs.smooth);
    opacity.value = withSpring(1, springs.smooth);
  };

  if (variant === 'primary') {
    return (
      <AnimatedPressable
        style={[styles.container, animatedStyle, disabled && styles.disabled, style]}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        accessibilityLabel={accessibilityLabel || title || 'Button'}
      >
        <LinearGradient
          colors={[colors.accent.gradient1, colors.accent.gradient2]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
        >
          <BlurView intensity={10} tint="dark" style={styles.blur}>
            {icon}
            {title ? <Text style={styles.textPrimary}>{title}</Text> : null}
          </BlurView>
        </LinearGradient>
      </AnimatedPressable>
    );
  }

  if (variant === 'secondary') {
    return (
      <AnimatedPressable
        style={[
          styles.container,
          styles.secondary,
          animatedStyle,
          disabled && styles.disabled,
          style,
        ]}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        accessibilityLabel={accessibilityLabel || title || 'Button'}
      >
        <BlurView intensity={20} tint="dark" style={styles.blur}>
          {icon}
          {title ? <Text style={styles.textSecondary}>{title}</Text> : null}
        </BlurView>
      </AnimatedPressable>
    );
  }

  return (
    <AnimatedPressable
      style={[styles.ghost, animatedStyle, disabled && styles.disabled, style]}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel={accessibilityLabel || title || 'Button'}
    >
      {icon}
      {title ? <Text style={styles.textGhost}>{title}</Text> : null}
    </AnimatedPressable>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    minHeight: 50,
  },
  gradient: {
    flex: 1,
  },
  blur: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    gap: 8,
  },
  secondary: {
    backgroundColor: colors.glass.bg,
    borderWidth: 1,
    borderColor: colors.glass.border,
  },
  ghost: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  textPrimary: {
    ...typography.labelLarge,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  textSecondary: {
    ...typography.labelLarge,
    color: colors.text.primary,
    textAlign: 'center',
  },
  textGhost: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
  },
  disabled: {
    opacity: 0.5,
  },
});
