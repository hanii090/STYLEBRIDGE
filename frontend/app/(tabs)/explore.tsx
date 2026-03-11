// app/(tabs)/explore.tsx - Explore grid with real API data
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Dimensions,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { SearchIcon as MagnifyingGlass } from '../../icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { Input, Chip, OutfitCard, OutfitCardSkeleton } from '../../components/ui';
import { filterCategories } from '../../constants/demo-data';
import { getExploreTranslations, searchProducts } from '../../services/api';
import * as WebBrowser from 'expo-web-browser';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_GAP = 12;

type ExploreItem = {
  id: string;
  title: string;
  direction: string;
  sourceImage?: string;
  vibes?: string[];
  likes?: number;
  isProduct?: boolean;
  shopUrl?: string;
};

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [allItems, setAllItems] = useState<ExploreItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [translationsRes, productsRes] = await Promise.allSettled([
        getExploreTranslations(),
        searchProducts({ limit: 30 }),
      ]);

      const translations: ExploreItem[] =
        translationsRes.status === 'fulfilled'
          ? (translationsRes.value.translations || []).map((t: any) => ({
              id: t.id,
              title: t.title,
              direction: t.direction,
              sourceImage: t.sourceImage,
              vibes: t.vibes || [],
              likes: t.likes,
            }))
          : [];

      const products: ExploreItem[] =
        productsRes.status === 'fulfilled'
          ? (productsRes.value.products || [])
              .filter((p: any) => p.images && p.images[0])
              .map((p: any) => ({
                id: p.id,
                title: p.name,
                direction: 'fusion' as const,
                sourceImage: p.images[0],
                vibes: p.occasion_tags || ['Stylish'],
                isProduct: true,
                shopUrl: p.shop_url || '',
              }))
          : [];

      // Interleave: translations first, then products fill the rest
      setAllItems([...translations, ...products]);
    } catch {
      setAllItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const onRefresh = async () => {
    setRefreshing(true);
    setLoading(true);
    await fetchData();
    setRefreshing(false);
  };

  const handleFilterPress = (filter: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedFilter(filter);
  };

  const filteredItems = allItems.filter((item) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      (item.vibes || []).some((v) => v.toLowerCase().includes(q));
    const matchesFilter =
      selectedFilter === 'All' ||
      (item.vibes || []).some((v) =>
        v.toLowerCase().includes(selectedFilter.toLowerCase())
      );
    return matchesSearch && matchesFilter;
  });

  const leftCol = filteredItems.filter((_, i) => i % 2 === 0);
  const rightCol = filteredItems.filter((_, i) => i % 2 !== 0);

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 16, paddingBottom: 120 },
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
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <Text style={styles.title}>Explore</Text>
        </Animated.View>

        {/* Search */}
        <Animated.View entering={FadeInDown.delay(150).springify()}>
          <Input
            placeholder="Search styles, occasions..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            icon={<MagnifyingGlass size={20} color={colors.text.tertiary} />}
            containerStyle={styles.searchInput}
          />
        </Animated.View>

        {/* Filter chips */}
        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScroll}
          >
            {filterCategories.map((filter) => (
              <Chip
                key={filter}
                label={filter}
                selected={selectedFilter === filter}
                onPress={() => handleFilterPress(filter)}
                size="small"
              />
            ))}
          </ScrollView>
        </Animated.View>

        {/* Loading skeletons */}
        {loading && (
          <View style={styles.gridContainer}>
            <View style={styles.column}>
              {[1, 2, 3].map((i) => <OutfitCardSkeleton key={i} />)}
            </View>
            <View style={styles.column}>
              {[4, 5, 6].map((i) => <OutfitCardSkeleton key={i} />)}
            </View>
          </View>
        )}

        {/* Empty state */}
        {!loading && filteredItems.length === 0 && (
          <Animated.View entering={FadeInUp.springify()} style={styles.emptyState}>
            <Text style={styles.emptyTitle}>
              {searchQuery ? 'No results found' : 'No looks yet'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery
                ? 'Try a different search term'
                : 'Upload an outfit to be the first to share a look!'}
            </Text>
          </Animated.View>
        )}

        {/* Masonry Grid */}
        {!loading && filteredItems.length > 0 && (
          <View style={styles.gridContainer}>
            <View style={styles.column}>
              {leftCol.map((item, index) => (
                <Animated.View
                  key={item.id}
                  entering={FadeInUp.delay(250 + index * 50).springify()}
                >
                  <OutfitCard
                    id={item.id}
                    title={item.title}
                    image={item.sourceImage || ''}
                    direction={item.direction as any}
                    likes={item.likes}
                    onPress={() => {
                      if (item.isProduct && item.shopUrl) {
                        WebBrowser.openBrowserAsync(item.shopUrl);
                      } else if (!item.isProduct) {
                        router.push(`/translate/${item.id}`);
                      }
                    }}
                    size={index % 2 === 0 ? 'large' : 'medium'}
                  />
                </Animated.View>
              ))}
            </View>
            <View style={styles.column}>
              {rightCol.map((item, index) => (
                <Animated.View
                  key={item.id}
                  entering={FadeInUp.delay(280 + index * 50).springify()}
                >
                  <OutfitCard
                    id={item.id}
                    title={item.title}
                    image={item.sourceImage || ''}
                    direction={item.direction as any}
                    likes={item.likes}
                    onPress={() => {
                      if (item.isProduct && item.shopUrl) {
                        WebBrowser.openBrowserAsync(item.shopUrl);
                      } else if (!item.isProduct) {
                        router.push(`/translate/${item.id}`);
                      }
                    }}
                    size={index % 2 === 0 ? 'medium' : 'large'}
                  />
                </Animated.View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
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
  title: {
    ...typography.displaySmall,
    color: colors.text.primary,
    marginBottom: 16,
  },
  searchInput: {
    marginBottom: 16,
  },
  filterScroll: {
    gap: 8,
    paddingRight: 20,
    marginBottom: 24,
  },
  gridContainer: {
    flexDirection: 'row',
    gap: CARD_GAP,
  },
  column: {
    flex: 1,
    gap: CARD_GAP,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 8,
  },
  emptyTitle: {
    ...typography.headlineMedium,
    color: colors.text.primary,
  },
  emptySubtitle: {
    ...typography.bodyMedium,
    color: colors.text.tertiary,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
});
