// app/(tabs)/wardrobe.tsx - Wardrobe with outfit images
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  RefreshControl,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {
  Plus,
  Check,
  Sparkle,
} from 'phosphor-react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, radius } from '../../theme/spacing';
import { Card, Chip, Button } from '../../components/ui';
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
  } | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const displayItems = wardrobeItems.length > 0 
    ? wardrobeItems 
    : demoWardrobeItems;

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
        wardrobe_items: selectedItems.map(item => ({
          id: item.id,
          name: item.name,
          category: item.category,
          color: item.color,
        })),
      });
      
      setMixMatchResult({
        suggestion: response.suggestion,
        matchScore: response.match_score,
        occasion: response.occasion,
      });
    } catch (error) {
      setMixMatchResult({
        suggestion: 'These pieces create a balanced, stylish look! The colors complement each other beautifully.',
        matchScore: 82,
        occasion: 'Smart Casual',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 16, paddingBottom: selectedWardrobeItems.length > 0 ? 280 : 120 },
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
            <Text style={styles.title}>My Wardrobe</Text>
            <Text style={styles.subtitle}>{displayItems.length} items</Text>
          </View>
          <Pressable 
            style={styles.addButton} 
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            }}
          >
            <Plus size={20} color={colors.accent.primary} weight="bold" />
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
              <Chip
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
                {item.image ? (
                  <Image source={{ uri: item.image }} style={styles.itemImage} resizeMode="cover" />
                ) : (
                  <View style={[styles.itemImage, { backgroundColor: item.color }]} />
                )}
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
                  <Text style={styles.itemCategory}>{item.category}</Text>
                </View>
                {selectedWardrobeItems.includes(item.id) && (
                  <View style={styles.checkBadge}>
                    <Check size={12} color={colors.text.inverse} weight="bold" />
                  </View>
                )}
              </Pressable>
            </Animated.View>
          ))}
          
          {/* Add item placeholder */}
          <Animated.View entering={FadeInUp.delay(200 + filteredItems.length * 50).springify()}>
            <Pressable style={styles.addItemCard}>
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

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.selectedItemsScroll}
          >
            {displayItems
              .filter((item) => selectedWardrobeItems.includes(item.id))
              .map((item) => (
                <View key={item.id} style={styles.selectedItemThumb}>
                  {item.image ? (
                    <Image source={{ uri: item.image }} style={styles.thumbImage} resizeMode="cover" />
                  ) : (
                    <View style={[styles.thumbImage, { backgroundColor: item.color }]} />
                  )}
                </View>
              ))}
          </ScrollView>

          <Button
            title={isGenerating ? "Generating..." : "Create Outfit"}
            onPress={handleGenerateOutfit}
            disabled={isGenerating}
            fullWidth
            icon={<Sparkle size={18} color={colors.text.inverse} weight="fill" />}
          />

          {mixMatchResult && (
            <Card variant="elevated" style={styles.resultCard}>
              <Text style={styles.resultSuggestion}>{mixMatchResult.suggestion}</Text>
              <View style={styles.resultStats}>
                <View style={styles.scoreBadge}>
                  <Text style={styles.scoreValue}>{mixMatchResult.matchScore}%</Text>
                  <Text style={styles.scoreLabel}>Match</Text>
                </View>
                <Chip label={mixMatchResult.occasion} size="small" selected />
              </View>
            </Card>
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
    ...typography.displaySmall,
    color: colors.text.primary,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
    marginTop: 4,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent.muted,
    justifyContent: 'center',
    alignItems: 'center',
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
    width: 105,
    borderRadius: radius.lg,
    backgroundColor: colors.card.bg,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  wardrobeItemSelected: {
    borderColor: colors.accent.primary,
  },
  itemImage: {
    width: '100%',
    height: 100,
  },
  itemInfo: {
    padding: spacing.sm,
  },
  itemName: {
    ...typography.bodySmall,
    color: colors.text.primary,
    fontWeight: '500',
  },
  itemCategory: {
    ...typography.caption,
    color: colors.text.tertiary,
  },
  checkBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accent.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addItemCard: {
    width: 105,
    height: 140,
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
    marginBottom: 12,
  },
  mixMatchTitle: {
    ...typography.headlineMedium,
    color: colors.text.primary,
  },
  clearText: {
    ...typography.labelLarge,
    color: colors.accent.primary,
  },
  selectedItemsScroll: {
    gap: 8,
    marginBottom: 16,
  },
  selectedItemThumb: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  resultCard: {
    marginTop: 16,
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
