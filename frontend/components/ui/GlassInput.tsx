// components/ui/GlassInput.tsx
import React, { useState } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  ViewStyle,
  StyleProp,
  TextInputProps,
} from 'react-native';
import { BlurView } from 'expo-blur';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius, spacing } from '../../theme/spacing';
import { timings } from '../../animations/timings';

interface GlassInputProps extends TextInputProps {
  containerStyle?: StyleProp<ViewStyle>;
  icon?: React.ReactNode;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const AnimatedView = Animated.createAnimatedComponent(View);

export const GlassInput: React.FC<GlassInputProps> = ({
  containerStyle,
  icon,
  leftIcon,
  rightIcon,
  onFocus: onFocusProp,
  onBlur: onBlurProp,
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const borderAnim = useSharedValue(0);

  const animatedBorderStyle = useAnimatedStyle(() => ({
    borderColor: borderAnim.value === 1
      ? colors.glass.borderActive
      : colors.glass.border,
    shadowOpacity: borderAnim.value * 0.12,
    shadowRadius: 8,
    shadowColor: colors.accent.primary,
  }));

  const handleFocus = (e: any) => {
    setIsFocused(true);
    borderAnim.value = withTiming(1, { duration: 160 });
    onFocusProp?.(e);
  };

  const handleBlur = (e: any) => {
    setIsFocused(false);
    borderAnim.value = withTiming(0, { duration: 160 });
    onBlurProp?.(e);
  };

  return (
    <AnimatedView
      style={[styles.container, animatedBorderStyle, containerStyle]}
    >
      <BlurView intensity={20} tint="light" style={styles.blur}>
        {(leftIcon ?? icon) && (
          <View style={styles.iconContainer}>{leftIcon ?? icon}</View>
        )}
        <TextInput
          style={styles.input}
          placeholderTextColor={colors.text.tertiary}
          onFocus={handleFocus}
          onBlur={handleBlur}
          accessibilityLabel={props.placeholder || 'Text input'}
          {...props}
        />
        {rightIcon && <View style={styles.iconContainer}>{rightIcon}</View>}
      </BlurView>
    </AnimatedView>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.glass.bg,
    borderWidth: 1,
    borderColor: colors.glass.border,
  },
  blur: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  iconContainer: {
    marginRight: spacing.sm,
  },
  input: {
    flex: 1,
    ...typography.bodyMedium,
    color: colors.text.primary,
    paddingVertical: spacing.md,
    minHeight: 48,
  },
});
