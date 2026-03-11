// app/(tabs)/explore.tsx - Explore grid with outfit images
import React, { useState } from 'react';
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
import { spacing, radius } from '../../theme/spacing';
import { Input, Chip, OutfitCard } from '../../components/ui';
import { filterCategories, demoTranslations, trendingLooks } from '../../constants/demo-data';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_GAP = 12;
const CARD_WIDTH = (SCREEN_WIDTH - 40 - CARD_GAP) / 2;

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const exploreItems = [
    ...demoTranslations,
    ...trendingLooks.map((t, i) => ({
      id: `explore-${i}`,
      title: t.title,
      direction: t.direction,
      sourceImage: t.image,
      vibes: ['Stylish'],
      likes: t.likes,
    })),
  ];

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  };

  const handleFilterPress = (filter: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedFilter(filter);
  };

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

        {/* Masonry Grid */}
        <View style={styles.gridContainer}>
          <View style={styles.column}>
            {exploreItems
              .filter((_, i) => i % 2 === 0)
              .map((item, index) => (
                <Animated.View
                  key={item.id}
                  entering={FadeInUp.delay(250 + index * 50).springify()}
                >
                  <OutfitCard
                    id={item.id}
                    title={item.title}
                    image={item.sourceImage}
                    direction={item.direction}
                    likes={'likes' in item ? item.likes : undefined}
                    onPress={() => {
                      router.push(`/translate/${item.id}`);
                    }}
                    size={index % 2 === 0 ? 'large' : 'medium'}
                  />
                </Animated.View>
              ))}
          </View>
          <View style={styles.column}>
            {exploreItems
              .filter((_, i) => i % 2 !== 0)
              .map((item, index) => (
                <Animated.View
                  key={item.id}
                  entering={FadeInUp.delay(280 + index * 50).springify()}
                >
                  <OutfitCard
                    id={item.id}
                    title={item.title}
                    image={item.sourceImage}
                    direction={item.direction}
                    likes={'likes' in item ? item.likes : undefined}
                    onPress={() => {
                      router.push(`/translate/${item.id}`);
                    }}
                    size={index % 2 === 0 ? 'medium' : 'large'}
                  />
                </Animated.View>
              ))}
          </View>
        </View>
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
});
