// app/(tabs)/explore.tsx - Explore grid screen
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  MagnifyingGlass,
  ImageSquare,
  Heart,
} from 'phosphor-react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, radius } from '../../theme/spacing';
import { GlassCard, GlassChip, GlassInput, DirectionTag, ShimmerLoader } from '../../components/ui';
import { filterCategories, demoTranslations, trendingLooks } from '../../constants/demo-data';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = (SCREEN_WIDTH - 52) / 2;

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Mock explore data - combining demo data
  const exploreItems = [
    ...demoTranslations,
    ...trendingLooks.map((t, i) => ({
      id: `explore-${i}`,
      title: t.title,
      direction: t.direction,
      vibes: ['Stylish'],
      likes: t.likes,
      height: i % 2 === 0 ? 260 : 180,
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
      <LinearGradient
        colors={[colors.bg.gradient1, colors.bg.gradient2]}
        style={StyleSheet.absoluteFillObject}
      />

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
          <GlassInput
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
              <GlassChip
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
                  entering={FadeInUp.delay(250 + index * 30).springify()}
                >
                  <Pressable
                    style={[
                      styles.gridCard,
                      { height: index % 2 === 0 ? 260 : 180 },
                    ]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      router.push(`/translate/${item.id}`);
                    }}
                  >
                    <View style={styles.cardImagePlaceholder}>
                      <ImageSquare
                        size={40}
                        color={colors.text.tertiary}
                        weight="thin"
                      />
                    </View>
                    <LinearGradient
                      colors={['transparent', 'rgba(0,0,0,0.8)']}
                      style={styles.cardOverlay}
                    >
                      <DirectionTag direction={item.direction} size="small" />
                      <Text style={styles.cardTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                      {'likes' in item && (
                        <View style={styles.likesRow}>
                          <Heart
                            size={12}
                            color={colors.accent.secondary}
                            weight="fill"
                          />
                          <Text style={styles.likesText}>{item.likes}</Text>
                        </View>
                      )}
                    </LinearGradient>
                  </Pressable>
                </Animated.View>
              ))}
          </View>
          <View style={styles.column}>
            {exploreItems
              .filter((_, i) => i % 2 !== 0)
              .map((item, index) => (
                <Animated.View
                  key={item.id}
                  entering={FadeInUp.delay(280 + index * 30).springify()}
                >
                  <Pressable
                    style={[
                      styles.gridCard,
                      { height: index % 2 === 0 ? 180 : 260 },
                    ]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      router.push(`/translate/${item.id}`);
                    }}
                  >
                    <View style={styles.cardImagePlaceholder}>
                      <ImageSquare
                        size={40}
                        color={colors.text.tertiary}
                        weight="thin"
                      />
                    </View>
                    <LinearGradient
                      colors={['transparent', 'rgba(0,0,0,0.8)']}
                      style={styles.cardOverlay}
                    >
                      <DirectionTag direction={item.direction} size="small" />
                      <Text style={styles.cardTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                    </LinearGradient>
                  </Pressable>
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
    ...typography.displayMedium,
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
    gap: 12,
  },
  column: {
    flex: 1,
    gap: 12,
  },
  gridCard: {
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: colors.bg.tertiary,
  },
  cardImagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.bg.secondary,
  },
  cardOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 12,
    gap: 4,
  },
  cardTitle: {
    ...typography.headlineSmall,
    color: colors.text.primary,
  },
  likesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  likesText: {
    ...typography.bodySmall,
    color: colors.text.secondary,
  },
});
