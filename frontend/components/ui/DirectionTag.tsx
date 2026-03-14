// components/ui/DirectionTag.tsx - Direction indicator tag
import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius, spacing } from '../../theme/spacing';

type Direction = 'westernToDesi' | 'desiToWestern' | 'fusion';

interface DirectionTagProps {
  direction: Direction;
  size?: 'small' | 'medium';
}

export const DirectionTag: React.FC<DirectionTagProps> = ({
  direction,
  size = 'medium',
}) => {
  const getConfig = () => {
    switch (direction) {
      case 'westernToDesi':
        return {
          label: 'Western → Desi',
          ...colors.direction.westernToDesi,
        };
      case 'desiToWestern':
        return {
          label: 'Desi → Western',
          ...colors.direction.desiToWestern,
        };
      case 'fusion':
        return {
          label: 'Fusion',
          ...colors.direction.fusion,
        };
    }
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
