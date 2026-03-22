// components/ui/EmptyState.tsx - Production-ready empty state component
import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import type { IconProps } from 'phosphor-react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';

interface EmptyStateProps {
  icon: React.ComponentType<IconProps>;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  variant?: 'default' | 'compact';
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  variant = 'default',
}: EmptyStateProps) {
  const isCompact = variant === 'compact';

  return (
    <View style={[styles.container, isCompact && styles.containerCompact]}>
      <View style={[styles.iconContainer, isCompact && styles.iconContainerCompact]}>
        <Icon
          size={isCompact ? 40 : 56}
          color={colors.text.tertiary}
          weight="duotone"
        />
      </View>

      <Text style={[styles.title, isCompact && styles.titleCompact]}>
        {title}
      </Text>

      <Text style={[styles.description, isCompact && styles.descriptionCompact]}>
        {description}
      </Text>

      {actionLabel && onAction && (
        <Pressable
          style={styles.actionButton}
          onPress={onAction}
          accessibilityLabel={actionLabel}
          accessibilityRole="button"
        >
          <Text style={styles.actionButtonText}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 48,
  },
  containerCompact: {
    paddingVertical: 32,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.bg.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  iconContainerCompact: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginBottom: 16,
  },
  title: {
    ...typography.headlineMedium,
    color: colors.text.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  titleCompact: {
    ...typography.headlineSmall,
    marginBottom: 6,
  },
  description: {
    ...typography.bodyMedium,
    color: colors.text.tertiary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  descriptionCompact: {
    ...typography.bodySmall,
    lineHeight: 18,
    marginBottom: 16,
  },
  actionButton: {
    backgroundColor: colors.accent.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: radius.xl,
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionButtonText: {
    ...typography.labelLarge,
    color: colors.text.inverse,
  },
});
