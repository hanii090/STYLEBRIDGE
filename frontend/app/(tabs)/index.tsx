// app/(tabs)/index.tsx - Home screen with clean design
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
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  Camera,
  ArrowRight,
  Sparkle,
} from 'phosphor-react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, radius } from '../../theme/spacing';
import { Card, Chip, OutfitCard, Button } from '../../components/ui';
import { useStore, Direction } from '../../store/useStore';
import { demoTranslations, trendingLooks } from '../../constants/demo-data';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    selectedDirection,
    setSelectedDirection,
    recentTranslations,
  } = useStore();
  const [refreshing, setRefreshing] = useState(false);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const handleUpload = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      router.push({
        pathname: '/translate/analyzing',
        params: { imageBase64: result.assets[0].base64 },
      });
    }
  };

  const handleDirectionChange = (direction: Direction) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedDirection(direction);
  };

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  };

  const displayTranslations = recentTranslations.length > 0 
    ? recentTranslations 
    : demoTranslations;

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
          <Text style={styles.greeting}>{getGreeting()}</Text>
          <Text style={styles.subtitle}>
            What outfit are you translating today?
          </Text>
        </Animated.View>

        {/* Upload Zone */}
        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <Card
            variant="outlined"
            onPress={handleUpload}
            style={styles.uploadZone}
          >
            <View style={styles.uploadContent}>
              <View style={styles.uploadIconContainer}>
                <Camera size={32} color={colors.accent.primary} weight="duotone" />
              </View>
              <View style={styles.uploadTextContainer}>
                <Text style={styles.uploadTitle}>Upload an outfit</Text>
                <Text style={styles.uploadSubtitle}>
                  From your camera roll or take a photo
                </Text>
              </View>
              <ArrowRight size={20} color={colors.text.tertiary} />
            </View>
          </Card>
        </Animated.View>

        {/* Direction Selector */}
        <Animated.View
          entering={FadeInDown.delay(300).springify()}
          style={styles.directionSection}
        >
          <Text style={styles.sectionLabel}>Translation Direction</Text>
          <View style={styles.directionContainer}>
            <Chip
              label="Western → Desi"
              selected={selectedDirection === 'westernToDesi'}
              variant="terracotta"
              onPress={() => handleDirectionChange('westernToDesi')}
            />
            <Chip
              label="Desi → Western"
              selected={selectedDirection === 'desiToWestern'}
              variant="sage"
              onPress={() => handleDirectionChange('desiToWestern')}
            />
            <Chip
              label="Fusion"
              selected={selectedDirection === 'fusion'}
              variant="sand"
              onPress={() => handleDirectionChange('fusion')}
            />
          </View>
        </Animated.View>

        {/* Recent Translations */}
        <Animated.View entering={FadeInDown.delay(400).springify()}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Translations</Text>
            <Pressable>
              <Text style={styles.seeAllText}>See all</Text>
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.recentScroll}
          >
            {displayTranslations.slice(0, 4).map((item, index) => (
              <Animated.View
                key={item.id}
                entering={FadeInRight.delay(450 + index * 80).springify()}
              >
                <OutfitCard
                  id={item.id}
                  title={item.title}
                  image={item.sourceImage}
                  direction={item.direction}
                  onPress={() => {
                    router.push(`/translate/${item.id}`);
                  }}
                  size="medium"
                />
              </Animated.View>
            ))}
          </ScrollView>
        </Animated.View>

        {/* Trending */}
        <Animated.View entering={FadeInDown.delay(600).springify()}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Text style={styles.sectionTitle}>Trending This Week</Text>
              <Sparkle size={16} color={colors.accent.primary} weight="fill" />
            </View>
          </View>

          <View style={styles.trendingGrid}>
            {trendingLooks.slice(0, 2).map((item, index) => (
              <Animated.View
                key={item.id}
                entering={FadeInDown.delay(650 + index * 100).springify()}
                style={styles.trendingItem}
              >
                <OutfitCard
                  id={item.id}
                  title={item.title}
                  image={item.image}
                  direction={item.direction}
                  likes={item.likes}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  size="large"
                />
              </Animated.View>
            ))}
          </View>
        </Animated.View>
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
  greeting: {
    ...typography.displaySmall,
    color: colors.text.primary,
    marginBottom: 4,
  },
  subtitle: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    marginBottom: 24,
  },
  uploadZone: {
    marginBottom: 28,
    borderStyle: 'dashed',
  },
  uploadContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  uploadIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.accent.muted,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  uploadTextContainer: {
    flex: 1,
  },
  uploadTitle: {
    ...typography.headlineMedium,
    color: colors.text.primary,
    marginBottom: 2,
  },
  uploadSubtitle: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
  },
  directionSection: {
    marginBottom: 32,
  },
  sectionLabel: {
    ...typography.labelMedium,
    color: colors.text.tertiary,
    marginBottom: 12,
  },
  directionContainer: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    ...typography.headlineMedium,
    color: colors.text.primary,
  },
  seeAllText: {
    ...typography.labelLarge,
    color: colors.accent.primary,
  },
  recentScroll: {
    gap: 12,
    paddingRight: 20,
    marginBottom: 32,
  },
  trendingGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  trendingItem: {
    flex: 1,
  },
});
