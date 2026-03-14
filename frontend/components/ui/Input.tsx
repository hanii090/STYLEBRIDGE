// components/ui/Input.tsx - Text input component
import React, { useState } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  ViewStyle,
  StyleProp,
  TextInputProps,
} from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius, spacing } from '../../theme/spacing';

interface InputProps extends TextInputProps {
  containerStyle?: StyleProp<ViewStyle>;
  icon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  containerStyle,
  icon,
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View
      style={[
        styles.container,
        isFocused && styles.focused,
        containerStyle,
      ]}
    >
      {icon && <View style={styles.iconContainer}>{icon}</View>}
      <TextInput
        style={styles.input}
        placeholderTextColor={colors.text.tertiary}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        accessibilityLabel={props.placeholder || 'Text input'}
        {...props}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card.bg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.card.border,
    paddingHorizontal: spacing.lg,
  },
  focused: {
    borderColor: colors.accent.primary,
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
