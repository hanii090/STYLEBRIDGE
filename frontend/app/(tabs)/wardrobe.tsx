// app/(tabs)/wardrobe.tsx — Zeba Saved Looks grid (modernized)
import React, { useRef, useCallback } from 'react';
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
import Animated, { FadeInDown, FadeInUp, FadeIn, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { Heart, X, Sparkle, ShareNetwork, Camera } from '../../icons';
import { colors } from '../../theme/colors';
import { typography, fonts } from '../../theme/typography';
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
  const entering = hasAnimated.current ? undefined : FadeInDown.delay(50).duration(400).easing(Easing.out(Easing.cubic));
  const enteringUp = hasAnimated.current ? undefined : FadeInUp.delay(120).duration(400).easing(Easing.out(Easing.cubic));
  if (!hasAnimated.current) hasAnimated.current = true;

  const handleDelete = useCallback((look: SavedLook) => {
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
  }, [removeSavedLook]);

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString('en-PK', { day: 'numeric', month: 'short' });
  };

  const timeAgo = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return formatDate(iso);
  };

  const TAB_BAR_HEIGHT = 72;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <Animated.View entering={entering} style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Saved Looks</Text>
          {savedLooks.length > 0 && (
            <View style={styles.countBadge}>
              <Text style={styles.countText}>{savedLooks.length}</Text>
            </View>
          )}
        </View>
        <Text style={styles.subtitle}>
          {savedLooks.length === 0
            ? 'Your virtual wardrobe awaits'
            : `${savedLooks.length} look${savedLooks.length !== 1 ? 's' : ''} saved`}
        </Text>
      </Animated.View>

      {savedLooks.length === 0 ? (
        <Animated.View entering={enteringUp} style={styles.emptyState}>
          <View style={styles.emptyIconContainer}>
            <View style={styles.emptyIconRing}>
              <Heart size={36} color={colors.accent.primary} weight="thin" />
            </View>
          </View>
          <Text style={styles.emptyTitle}>No saved looks yet</Text>
          <Text style={styles.emptySubtitle}>
            Try on an outfit and tap "Save" to build your personal lookbook.
          </Text>
          <Pressable
            style={styles.emptyBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.replace('/');
            }}
          >
            <LinearGradient
              colors={[colors.accent.gradient1, colors.accent.gradient2]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.emptyBtnGradient}
            >
              <Sparkle size={16} color={colors.text.inverse} weight="fill" />
              <Text style={styles.emptyBtnText}>Try an Outfit</Text>
            </LinearGradient>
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
            { paddingBottom: insets.bottom + TAB_BAR_HEIGHT + 32 },
          ]}
          showsVerticalScrollIndicator={false}
          initialNumToRender={6}
          maxToRenderPerBatch={4}
          windowSize={5}
          renderItem={({ item: look, index }) => (
            <Animated.View
              entering={FadeIn.delay(60 + index * 40).duration(300)}
              style={styles.card}
            >
              <Pressable
                style={styles.cardInner}
                onLongPress={() => handleDelete(look)}
              >
                <Image
                  source={{ uri: look.fileUri || (look.imageBase64 ? `data:image/jpeg;base64,${look.imageBase64}` : getLookUri(look.id)) }}
                  style={styles.cardImage}
                  resizeMode="cover"
                />
                <LinearGradient
                  colors={['transparent', 'rgba(0,0,0,0.45)']}
                  style={styles.cardOverlay}
                />
                <View style={styles.cardFooter}>
                  <Text style={styles.cardDate}>{timeAgo(look.createdAt)}</Text>
                  <Pressable onPress={() => handleDelete(look)} hitSlop={14} style={styles.deleteBtn}>
                    <X size={14} color="rgba(255,255,255,0.8)" />
                  </Pressable>
                </View>
              </Pressable>
            </Animated.View>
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
    gap: 4,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    ...typography.displaySmall,
    color: colors.text.primary,
  },
  countBadge: {
    backgroundColor: colors.accent.primary,
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  countText: {
    fontSize: 11,
    fontFamily: 'DMSans_700Bold',
    color: colors.text.inverse,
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
    gap: 14,
  },
  emptyIconContainer: {
    marginBottom: 8,
  },
  emptyIconRing: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.accent.muted,
    borderWidth: 1.5,
    borderColor: colors.accent.primary + '25',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    ...typography.headlineLarge,
    color: colors.text.primary,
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
    borderRadius: radius.full,
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },
  emptyBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 28,
  },
  emptyBtnText: {
    ...typography.labelLarge,
    color: colors.text.inverse,
    fontSize: 15,
  },
  grid: {
    paddingHorizontal: 16,
    gap: 10,
  },
  row: {
    gap: 10,
  },
  card: {
    width: CARD_W,
    borderRadius: radius.xl,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardInner: {
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  cardImage: {
    width: '100%',
    height: CARD_W * 1.4,
  },
  cardOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 50,
  },
  cardFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  cardDate: {
    fontSize: 10,
    fontFamily: 'DMSans_500Medium',
    color: 'rgba(255,255,255,0.85)',
    letterSpacing: 0.2,
  },
  deleteBtn: {
    padding: 4,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 10,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
