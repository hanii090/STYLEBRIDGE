// app/(tabs)/upload.tsx - Placeholder for center FAB
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';

// This screen is never shown - the FAB handles navigation directly
export default function UploadPlaceholder() {
  return <View style={styles.container} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
});
