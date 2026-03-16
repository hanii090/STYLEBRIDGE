// components/ui/DirectionTag.tsx - Direction indicator tag
import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius, spacing } from '../../theme/spacing';

type Direction = 'westernToDesi' | 'desiToWestern' | 'fusion' | 'western-to-desi' | 'desi-to-western' | string;

interface DirectionTagProps {
  direction: Direction;
  size?: 'small' | 'medium';
}

const FALLBACK = { label: 'Fusion', bg: '#F0EDE5', text: '#8B7355' };

export const DirectionTag: React.FC<DirectionTagProps> = ({
  direction,
  size = 'medium',
}) => {
  const getConfig = () => {
    const d = (direction ?? '').toLowerCase().replace(/[-_\s]/g, '');
    if (d.includes('westerntodesi') || d.includes('western'))
      return { label: 'Western → Desi', ...colors.direction.westernToDesi };
    if (d.includes('desitowestern') || d.includes('desi'))
      return { label: 'Desi → Western', ...colors.direction.desiToWestern };
    if (d.includes('fusion'))
      return { label: 'Fusion', ...colors.direction.fusion };
    return FALLBACK;
  };

  const config = getConfig();

  return (
    <View
      style={[
        styles.container,
        size === 'small' && styles.small,
        { backgroundColor: config.bg },
      ]}
    >
      <Text
        style={[
          size === 'small' ? styles.labelSmall : styles.label,
          { color: config.text },
        ]}
      >
        {config.label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.sm + 2,
    borderRadius: radius.sm,
    alignSelf: 'flex-start',
  },
  small: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  label: {
    ...typography.labelSmall,
    fontSize: 10,
  },
  labelSmall: {
    fontSize: 9,
    fontFamily: 'DMSans_600SemiBold',
    letterSpacing: 0.5,
  },
});
