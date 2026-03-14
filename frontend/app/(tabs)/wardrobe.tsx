// app/(tabs)/wardrobe.tsx - Digital Closet with smart organisation
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
  Alert,
  Dimensions,
} from 'react-native';
import Animated, {
  FadeInDown,
  FadeInUp,
  SlideInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  Plus,
  Sparkle,
  Lock,
  LockOpen,
  Heart,
} from '../../icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { GlassCard, GlassChip, GlassButton } from '../../components/ui';
import { WardrobeItemCard } from '../../components/wardrobe/WardrobeItemCard';
import { AddItemFlow } from '../../components/wardrobe/AddItemFlow';
import { useStore, WardrobeItem } from '../../store/useStore';
import { getMixMatchSuggestion } from '../../services/api';
import { springs } from '../../animations/springs';

const CATEGORIES = ['All', 'Tops', 'Bottoms', 'Outerwear', 'Shoes', 'Accessories', 'Wishlist'];
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const TAB_WIDTH = (SCREEN_WIDTH - 40) / CATEGORIES.length;
const CARD_WIDTH = (SCREEN_WIDTH - 44) / 2;

export default function WardrobeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    wardrobeItems,
    selectedWardrobeItems,
    toggleWardrobeSelection,
    clearWardrobeSelection,
    addWardrobeItem,
    removeWardrobeItem,
    toggleWishlist,
    ownItemsOnly,
    setOwnItemsOnly,
  } = useStore();

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [refreshing, setRefreshing] = useState(false);
  const [mixMatchResult, setMixMatchResult] = useState<{ suggestion: string; matchScore: number; occasion: string } | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showAddFlow, setShowAddFlow] = useState(false);

  const tabIndicatorX = useSharedValue(0);
  const tabIndicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tabIndicatorX.value }],
  }));

  const allItems: WardrobeItem[] = wardrobeItems;

  const filteredItems = allItems.filter((item) => {
    if (selectedCategory === 'Wishlist') return !!item.is_wishlist;
    if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
    if (ownItemsOnly && item.is_wishlist) return false;
    return true;
  });

  const wishlistCount = allItems.filter((i) => i.is_wishlist).length;

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 800);
  };

  const handleCategoryPress = (category: string, index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedCategory(category);
    tabIndicatorX.value = withSpring(index * TAB_WIDTH, springs.stiff);
  };

  const handleItemLongPress = (id: string) => {
    Alert.alert(
      'Item Options',
      '',
      [
        { text: 'Build Outfit Around This', onPress: () => router.push(`/outfits/generate?anchorId=${id}`) },
        { text: 'Try On', onPress: () => router.push('/tryon') },
        { text: 'Remove', style: 'destructive', onPress: () => removeWardrobeItem(id) },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleGenerateOutfit = async () => {
    if (selectedWardrobeItems.length < 2) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsGenerating(true);
    try {
      const selectedItems = allItems.filter((item) => selectedWardrobeItems.includes(item.id));
      const response = await getMixMatchSuggestion({
        wardrobe_items: selectedItems.map((item) => ({ id: item.id, name: item.name, category: item.category, color: item.color })),
      });
      setMixMatchResult({ suggestion: response.suggestion, matchScore: response.match_score, occasion: response.occasion });
    } catch {
      setMixMatchResult({ suggestion: 'These pieces create a balanced, stylish look! The colours complement each other beautifully.', matchScore: 82, occasion: 'Smart Casual' });
    } finally {
      setIsGenerating(false);
    }
  };

  const renderItem = useCallback(({ item }: { item: WardrobeItem }) => (
    <WardrobeItemCard
      item={item}
      selected={selectedWardrobeItems.includes(item.id)}
      onPress={toggleWardrobeSelection}
      onLongPress={handleItemLongPress}
      onWishlistToggle={toggleWishlist}
      cardWidth={CARD_WIDTH}
    />
  ), [selectedWardrobeItems]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <Animated.View
        entering={FadeInDown.delay(50).duration(320).easing(Easing.out(Easing.cubic))}
        style={[styles.header, { paddingTop: insets.top + 12 }]}
      >
        <View>
          <Text style={styles.title}>My Closet</Text>
          <Text style={styles.subtitle}>{allItems.length} items · {wishlistCount} on wishlist</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            style={[styles.iconBtn, ownItemsOnly && styles.iconBtnActive]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setOwnItemsOnly(!ownItemsOnly);
            }}
          >
            {ownItemsOnly
              ? <Lock size={18} color={colors.accent.primary} weight="bold" />
              : <LockOpen size={18} color={colors.text.tertiary} />}
          </Pressable>
          <Pressable
            style={styles.addButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setShowAddFlow(true);
            }}
          >
            <Plus size={20} color="#FFF" weight="bold" />
          </Pressable>
        </View>
      </Animated.View>

      {/* Category tabs with animated underline */}
      <Animated.View entering={FadeInDown.delay(100).duration(320).easing(Easing.out(Easing.cubic))} style={styles.tabsWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
          {CATEGORIES.map((cat, i) => (
            <Pressable key={cat} style={styles.tab} onPress={() => handleCategoryPress(cat, i)}>
              <Text style={[styles.tabLabel, selectedCategory === cat && styles.tabLabelActive]}>
                {cat}{cat === 'Wishlist' && wishlistCount > 0 ? ` (${wishlistCount})` : ''}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        <View style={styles.tabUnderlineTrack}>
          <Animated.View style={[styles.tabUnderline, tabIndicatorStyle]} />
        </View>
      </Animated.View>

      {/* Own-items-only notice */}
      {ownItemsOnly && (
        <Animated.View entering={FadeInDown.duration(320).easing(Easing.out(Easing.cubic))} style={styles.ownItemsBanner}>
          <Lock size={12} color={colors.accent.primary} />
          <Text style={styles.ownItemsText}>Showing owned items only — wishlist hidden</Text>
        </Animated.View>
      )}

      {/* Grid */}
      {filteredItems.length === 0 ? (
        <Animated.View entering={FadeInUp.delay(200).duration(320).easing(Easing.out(Easing.cubic))} style={styles.emptyState}>
          <Heart size={48} color={colors.neutral.sand} weight="thin" />
          <Text style={styles.emptyTitle}>{selectedCategory === 'Wishlist' ? 'No wishlist items yet' : 'Your closet is empty'}</Text>
          <Text style={styles.emptySubtitle}>
            {selectedCategory === 'Wishlist'
              ? 'Save items you love to your wishlist'
              : 'Add your first piece to get started'}
          </Text>
          {selectedCategory !== 'Wishlist' && (
            <GlassButton
              title="Add First Item"
              onPress={() => setShowAddFlow(true)}
              variant="primary"
              style={styles.emptyBtn}
              icon={<Plus size={16} color="#FFF" />}
            />
          )}
        </Animated.View>
      ) : (
        <FlashList
          data={filteredItems}
          renderItem={renderItem}
          keyExtractor={(item) => (item as WardrobeItem).id}
          numColumns={2}
          // @ts-ignore
          estimatedItemSize={220}
          contentContainerStyle={{
            paddingHorizontal: 10,
            paddingBottom: selectedWardrobeItems.length > 0 ? 280 : insets.bottom + 100,
          }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent.primary} />
          }
          ListFooterComponent={
            <Pressable style={styles.addItemCard} onPress={() => setShowAddFlow(true)}>
              <Plus size={22} color={colors.text.tertiary} />
              <Text style={styles.addItemText}>Add item</Text>
            </Pressable>
          }
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        />
      )}

      {/* Mix & Match Panel */}
      {selectedWardrobeItems.length >= 2 && (
        <Animated.View
          entering={SlideInDown.duration(320).easing(Easing.out(Easing.cubic))}
          style={[styles.mixMatchPanel, { paddingBottom: insets.bottom + 80, zIndex: 100 }]}
        >
          <View style={styles.mixMatchHeader}>
            <Text style={styles.mixMatchTitle}>{selectedWardrobeItems.length} items selected</Text>
            <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); clearWardrobeSelection(); }}>
              <Text style={styles.clearText}>Clear</Text>
            </Pressable>
          </View>
          <GlassButton
            title={isGenerating ? 'Generating...' : 'Create Outfit'}
            onPress={handleGenerateOutfit}
            disabled={isGenerating}
            variant="primary"
            icon={<Sparkle size={18} color="#FFF" weight="fill" />}
          />
          {mixMatchResult && (
            <GlassCard style={styles.resultCard}>
              <Text style={styles.resultSuggestion}>{mixMatchResult.suggestion}</Text>
              <View style={styles.resultStats}>
                <View style={styles.scoreBadge}>
                  <Text style={styles.scoreValue}>{mixMatchResult.matchScore}%</Text>
                  <Text style={styles.scoreLabel}>Match</Text>
                </View>
                <GlassChip label={mixMatchResult.occasion} size="small" selected />
              </View>
            </GlassCard>
          )}
        </Animated.View>
      )}

      <AddItemFlow
        visible={showAddFlow}
        onClose={() => setShowAddFlow(false)}
        onSave={(item) => addWardrobeItem({ ...item, id: `w_${Date.now()}` })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  title: {
    ...typography.displaySmall,
    color: colors.text.primary,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
    marginTop: 4,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.bg.tertiary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconBtnActive: {
    backgroundColor: colors.accent.muted,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabsWrapper: {
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.sand,
    marginBottom: 2,
  },
  tabsScroll: {
    paddingHorizontal: 16,
  },
  tab: {
    width: TAB_WIDTH,
    paddingVertical: 10,
    alignItems: 'center',
  },
  tabLabel: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
  },
  tabLabelActive: {
    color: colors.accent.primary,
    fontWeight: '600',
  },
  tabUnderlineTrack: {
    height: 2,
    backgroundColor: 'transparent',
  },
  tabUnderline: {
    height: 2,
    width: TAB_WIDTH,
    backgroundColor: colors.accent.primary,
    borderRadius: 1,
  },
  ownItemsBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 6,
    backgroundColor: colors.accent.muted,
  },
  ownItemsText: {
    ...typography.bodySmall,
    color: colors.accent.primary,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 40,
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
  },
  emptyBtn: {
    marginTop: 8,
    minWidth: 160,
  },
  addItemCard: {
    width: CARD_WIDTH,
    height: 180,
    margin: 5,
    borderRadius: radius.lg,
    backgroundColor: colors.bg.tertiary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.neutral.sand,
    gap: 8,
  },
  addItemText: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
  },
  mixMatchPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.card.bg,
    borderTopLeftRadius: radius['2xl'],
    borderTopRightRadius: radius['2xl'],
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderColor: colors.card.border,
    shadowColor: colors.text.primary,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  mixMatchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mixMatchTitle: {
    ...typography.headlineMedium,
    color: colors.text.primary,
  },
  clearText: {
    ...typography.labelLarge,
    color: colors.accent.primary,
  },
  resultCard: {
    marginTop: 4,
  },
  resultSuggestion: {
    ...typography.bodyMedium,
    color: colors.text.primary,
    lineHeight: 22,
    marginBottom: 12,
  },
  resultStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  scoreBadge: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.semantic.success + '15',
    borderRadius: radius.md,
  },
  scoreValue: {
    ...typography.headlineLarge,
    color: colors.semantic.success,
  },
  scoreLabel: {
    ...typography.labelSmall,
    color: colors.semantic.success,
  },
});
