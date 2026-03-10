// app/(tabs)/wardrobe.tsx - Wardrobe screen with mix & match
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInUp, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {
  Plus,
  Check,
  Sparkle,
  TShirt,
} from 'phosphor-react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, radius } from '../../theme/spacing';
import { GlassCard, GlassChip, GlassButton } from '../../components/ui';
import { useStore, WardrobeItem } from '../../store/useStore';
import { wardrobeCategories, wardrobeItems as demoWardrobeItems } from '../../constants/demo-data';
import { getMixMatchSuggestion } from '../../services/api';

export default function WardrobeScreen() {
  const insets = useSafeAreaInsets();
  const {
    wardrobeItems,
    selectedWardrobeItems,
    toggleWardrobeSelection,
    clearWardrobeSelection,
    addWardrobeItem,
  } = useStore();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [refreshing, setRefreshing] = useState(false);
  const [mixMatchResult, setMixMatchResult] = useState<{
    suggestion: string;
    matchScore: number;
    occasion: string;
    missingPiece?: { name: string; type: string; color: string };
  } | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  // Combine store items with demo items if store is empty
  const displayItems = wardrobeItems.length > 0 
    ? wardrobeItems 
    : demoWardrobeItems.map(item => ({
        ...item,
        image: undefined,
      } as WardrobeItem));

  const filteredItems = selectedCategory === 'All'
    ? displayItems
    : displayItems.filter((item) => item.category === selectedCategory);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  };

  const handleCategoryPress = (category: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedCategory(category);
  };

  const handleItemPress = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleWardrobeSelection(id);
  };

  const handleGenerateOutfit = async () => {
    if (selectedWardrobeItems.length < 2) return;
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsGenerating(true);
    
    try {
      const selectedItems = displayItems.filter((item) =>
        selectedWardrobeItems.includes(item.id)
      );
      
      const response = await getMixMatchSuggestion({
        wardrobe_items: selectedItems,
      });
      
      setMixMatchResult({
        suggestion: response.suggestion,
        matchScore: response.match_score,
        occasion: response.occasion,
        missingPiece: response.missing_piece,
      });
    } catch (error) {
      // Fallback response
      setMixMatchResult({
        suggestion: 'These items create a balanced, cohesive look! The colors complement each other well.',
        matchScore: 82,
        occasion: 'Smart Casual',
        missingPiece: { name: 'Gold Dupatta', type: 'Accessory', color: '#D4A843' },
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAddItem = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // In a real app, this would open a modal/screen to add a new item
    const newItem: WardrobeItem = {
      id: `w${Date.now()}`,
      name: 'New Item',
      category: 'Tops',
      color: '#E94560',
    };
    addWardrobeItem(newItem);
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[colors.bg.gradient1, colors.bg.gradient2]}
        style={StyleSheet.absoluteFillObject}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 16, paddingBottom: selectedWardrobeItems.length > 0 ? 220 : 120 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accent.primary}
          />
        }
      >
        {/* Header */}
        <Animated.View entering={FadeInDown.delay(100).springify()} style={styles.header}>
          <View>
            <Text style={styles.title}>Your Wardrobe</Text>
            <Text style={styles.subtitle}>{displayItems.length} items</Text>
          </View>
          <Pressable style={styles.addButton} onPress={handleAddItem}>
            <Plus size={20} color={colors.text.primary} weight="bold" />
          </Pressable>
        </Animated.View>

        {/* Category tabs */}
        <Animated.View entering={FadeInDown.delay(150).springify()}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryScroll}
          >
            {wardrobeCategories.map((category) => (
              <GlassChip
                key={category}
                label={category}
                selected={selectedCategory === category}
                onPress={() => handleCategoryPress(category)}
                size="small"
              />
            ))}
          </ScrollView>
        </Animated.View>

        {/* Wardrobe Grid */}
        <View style={styles.gridContainer}>
          {filteredItems.map((item, index) => (
            <Animated.View
              key={item.id}
              entering={FadeInUp.delay(200 + index * 50).springify()}
            >
              <Pressable
                style={[
                  styles.wardrobeItem,
                  selectedWardrobeItems.includes(item.id) && styles.wardrobeItemSelected,
                ]}
                onPress={() => handleItemPress(item.id)}
              >
                <View style={[styles.itemColor, { backgroundColor: item.color }]} />
                <Text style={styles.itemName} numberOfLines={1}>
                  {item.name}
                </Text>
                {selectedWardrobeItems.includes(item.id) && (
                  <View style={styles.checkBadge}>
                    <Check size={12} color="#FFF" weight="bold" />
                  </View>
                )}
              </Pressable>
            </Animated.View>
          ))}
          
          {/* Add item placeholder */}
          <Animated.View entering={FadeInUp.delay(200 + filteredItems.length * 50).springify()}>
            <Pressable style={styles.addItemCard} onPress={handleAddItem}>
              <Plus size={24} color={colors.text.tertiary} />
              <Text style={styles.addItemText}>Add item</Text>
            </Pressable>
          </Animated.View>
        </View>
      </ScrollView>

      {/* Mix & Match Panel */}
      {selectedWardrobeItems.length >= 2 && (
        <Animated.View
          entering={SlideInDown.springify()}
          style={[styles.mixMatchPanel, { paddingBottom: insets.bottom + 100 }]}
        >
          <View style={styles.mixMatchHeader}>
            <Text style={styles.mixMatchTitle}>
              {selectedWardrobeItems.length} items selected
            </Text>
            <Pressable onPress={clearWardrobeSelection}>
              <Text style={styles.clearText}>Clear</Text>
            </Pressable>
          </View>

          {/* Selected items thumbnails */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.selectedItemsScroll}
          >
            {displayItems
              .filter((item) => selectedWardrobeItems.includes(item.id))
              .map((item) => (
                <View
                  key={item.id}
                  style={[styles.selectedItemThumb, { backgroundColor: item.color }]}
                />
              ))}
          </ScrollView>

          {/* Generate button */}
          <GlassButton
            title={isGenerating ? "Generating..." : "Generate Outfit ✨"}
            onPress={handleGenerateOutfit}
            disabled={isGenerating}
            icon={<Sparkle size={18} color="#FFF" weight="fill" />}
          />

          {/* Result */}
          {mixMatchResult && (
            <Animated.View entering={FadeInUp.springify()} style={styles.resultCard}>
              <View style={styles.resultHeader}>
                <Text style={styles.resultSuggestion}>{mixMatchResult.suggestion}</Text>
              </View>
              <View style={styles.resultStats}>
                <View style={styles.scoreBadge}>
                  <Text style={styles.scoreValue}>{mixMatchResult.matchScore}%</Text>
                  <Text style={styles.scoreLabel}>Match</Text>
                </View>
                <GlassChip label={mixMatchResult.occasion} size="small" />
              </View>
              {mixMatchResult.missingPiece && (
                <View style={styles.missingPiece}>
                  <Text style={styles.missingLabel}>Missing piece:</Text>
                  <View style={styles.missingItem}>
                    <View
                      style={[
                        styles.missingColor,
                        { backgroundColor: mixMatchResult.missingPiece.color },
                      ]}
                    />
                    <Text style={styles.missingName}>
                      {mixMatchResult.missingPiece.name}
                    </Text>
                  </View>
                </View>
              )}
            </Animated.View>
          )}
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  title: {
    ...typography.displayMedium,
    color: colors.text.primary,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
    marginTop: 4,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.glass.bg,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.glass.border,
  },
  categoryScroll: {
    gap: 8,
    marginBottom: 24,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  wardrobeItem: {
    width: 100,
    height: 120,
    borderRadius: radius.lg,
    backgroundColor: colors.bg.tertiary,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.glass.border,
  },
  wardrobeItemSelected: {
    borderColor: colors.metallic.gold,
    borderWidth: 2,
  },
  itemColor: {
    flex: 1,
  },
  itemName: {
    ...typography.bodySmall,
    color: colors.text.primary,
    padding: 8,
    backgroundColor: colors.bg.secondary,
  },
  checkBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.metallic.gold,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addItemCard: {
    width: 100,
    height: 120,
    borderRadius: radius.lg,
    backgroundColor: colors.glass.bg,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.glass.border,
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
    backgroundColor: colors.bg.secondary,
    borderTopLeftRadius: radius['2xl'],
    borderTopRightRadius: radius['2xl'],
    padding: 20,
    borderTopWidth: 1,
    borderColor: colors.glass.border,
  },
  mixMatchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  mixMatchTitle: {
    ...typography.headlineMedium,
    color: colors.text.primary,
  },
  clearText: {
    ...typography.bodyMedium,
    color: colors.accent.primary,
  },
  selectedItemsScroll: {
    gap: 8,
    marginBottom: 16,
  },
  selectedItemThumb: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
  },
  resultCard: {
    marginTop: 16,
    padding: 16,
    backgroundColor: colors.glass.bg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.glass.border,
  },
  resultHeader: {
    marginBottom: 12,
  },
  resultSuggestion: {
    ...typography.bodyMedium,
    color: colors.text.primary,
    lineHeight: 22,
  },
  resultStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  scoreBadge: {
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.semantic.success + '20',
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
  missingPiece: {
    marginTop: 12,
    padding: 12,
    backgroundColor: colors.semantic.warning + '15',
    borderRadius: radius.md,
  },
  missingLabel: {
    ...typography.labelSmall,
    color: colors.semantic.warning,
    marginBottom: 8,
  },
  missingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  missingColor: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  missingName: {
    ...typography.bodyMedium,
    color: colors.text.primary,
  },
});
