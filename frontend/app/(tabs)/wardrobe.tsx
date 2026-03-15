// app/(tabs)/wardrobe.tsx — Jhalak Saved Looks grid (try-on results)
import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Image,
  Alert,
  Dimensions,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { Heart, X } from '../../icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { useStore, type SavedLook } from '../../store/useStore';
import { removeLookFromDisk, getLookUri } from '../../services/lookStorage';

const { width: W } = Dimensions.get('window');
const CARD_W = (W - 52) / 2;

export default function SavedLooksScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { savedLooks, removeSavedLook } = useStore();
  const hasAnimated = useRef(false);
  const entering = hasAnimated.current ? undefined : FadeInDown.delay(50).duration(320).easing(Easing.out(Easing.cubic));
  const enteringUp = hasAnimated.current ? undefined : FadeInUp.delay(120).duration(320).easing(Easing.out(Easing.cubic));
  if (!hasAnimated.current) hasAnimated.current = true;

  const handleDelete = (look: SavedLook) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert('Remove Look', 'Delete this saved look?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          removeLookFromDisk(look.id);
          removeSavedLook(look.id);
        },
      },
    ]);
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString('en-PK', { day: 'numeric', month: 'short' });
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <Animated.View
        entering={entering}
        style={styles.header}
      >
        <Text style={styles.title}>Saved Looks</Text>
        <Text style={styles.subtitle}>{savedLooks.length} look{savedLooks.length !== 1 ? 's' : ''}</Text>
      </Animated.View>

      {savedLooks.length === 0 ? (
        <Animated.View
          entering={enteringUp}
          style={styles.emptyState}
        >
          <Heart size={56} color={colors.bg.tertiary} weight="thin" />
          <Text style={styles.emptyTitle}>No saved looks yet</Text>
          <Text style={styles.emptySubtitle}>
            After a try-on, tap "Save" on the result screen to keep it here.
          </Text>
          <Pressable
            style={styles.emptyBtn}
            onPress={() => router.replace('/')}
          >
            <Text style={styles.emptyBtnText}>Try an Outfit →</Text>
          </Pressable>
        </Animated.View>
      ) : (
        <FlatList
          data={savedLooks}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={[
            styles.grid,
            { paddingBottom: insets.bottom + 100 },
          ]}
          showsVerticalScrollIndicator={false}
          initialNumToRender={6}
          maxToRenderPerBatch={4}
          windowSize={5}
          renderItem={({ item: look }) => (
            <View style={styles.card}>
              <Image
                source={{ uri: look.fileUri || (look.imageBase64 ? `data:image/jpeg;base64,${look.imageBase64}` : getLookUri(look.id)) }}
                style={styles.cardImage}
                resizeMode="cover"
              />
              <View style={styles.cardFooter}>
                <Text style={styles.cardDate}>{formatDate(look.createdAt)}</Text>
                <Pressable onPress={() => handleDelete(look)} hitSlop={14} style={styles.deleteBtn}>
                  <X size={16} color={colors.text.tertiary} />
                </Pressable>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 2,
  },
  title: {
    ...typography.displaySmall,
    color: colors.text.primary,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyTitle: {
    ...typography.headlineMedium,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  emptySubtitle: {
    ...typography.bodyMedium,
    color: colors.text.tertiary,
    textAlign: 'center',
    lineHeight: 22,
  },
  emptyBtn: {
    marginTop: 8,
    backgroundColor: colors.accent.primary,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: radius.full,
  },
  emptyBtnText: {
    ...typography.labelLarge,
    color: colors.text.inverse,
  },
  grid: {
    paddingHorizontal: 16,
    gap: 12,
  },
  row: {
    gap: 12,
  },
  deleteBtn: {
    padding: 6,
  },
  card: {
    width: CARD_W,
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: colors.card.bg,
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  cardImage: {
    width: '100%',
    height: CARD_W * 1.35,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  cardDate: {
    ...typography.labelSmall,
    color: colors.text.tertiary,
  },
});
