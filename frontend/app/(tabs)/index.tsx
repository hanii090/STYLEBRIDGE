// app/(tabs)/index.tsx - Home / Translate screen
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
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  Camera,
  ImageSquare,
  Sparkle,
  ArrowRight,
  CaretRight,
} from 'phosphor-react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, radius } from '../../theme/spacing';
import { GlassCard, GlassChip, DirectionTag } from '../../components/ui';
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
          <Text style={styles.greeting}>{getGreeting()}</Text>
          <Text style={styles.subtitle}>
            What look are you translating today?
          </Text>
        </Animated.View>

        {/* Upload Zone */}
        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <GlassCard
            onPress={handleUpload}
            dashed
            style={styles.uploadZone}
          >
            <View style={styles.uploadContent}>
              <View style={styles.uploadIconContainer}>
                <Camera size={40} color={colors.metallic.gold} weight="duotone" />
              </View>
              <Text style={styles.uploadTitle}>Tap to translate an outfit</Text>
              <Text style={styles.uploadSubtitle}>
                Screenshot · Photo · Camera Roll
              </Text>
            </View>
          </GlassCard>
        </Animated.View>

        {/* Direction Selector */}
        <Animated.View
          entering={FadeInDown.delay(300).springify()}
          style={styles.directionContainer}
        >
          <GlassChip
            label="Western → Desi"
            selected={selectedDirection === 'westernToDesi'}
            variant="rose"
            onPress={() => handleDirectionChange('westernToDesi')}
          />
          <GlassChip
            label="Desi → Western"
            selected={selectedDirection === 'desiToWestern'}
            variant="teal"
            onPress={() => handleDirectionChange('desiToWestern')}
          />
          <GlassChip
            label="Fusion"
            selected={selectedDirection === 'fusion'}
            variant="gold"
            onPress={() => handleDirectionChange('fusion')}
          />
        </Animated.View>

        {/* Recent Translations */}
        <Animated.View entering={FadeInDown.delay(400).springify()}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent</Text>
            <Pressable style={styles.seeAllButton}>
              <Text style={styles.seeAllText}>See all</Text>
              <CaretRight size={14} color={colors.text.tertiary} />
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.recentScroll}
          >
            {displayTranslations.slice(0, 5).map((item, index) => (
              <Animated.View
                key={item.id}
                entering={FadeInRight.delay(450 + index * 80).springify()}
              >
                <Pressable
                  style={styles.recentCard}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    router.push(`/translate/${item.id}`);
                  }}
                >
                  <View style={styles.recentImagePlaceholder}>
                    <ImageSquare size={40} color={colors.text.tertiary} weight="thin" />
                  </View>
                  <View style={styles.recentOverlay}>
                    <DirectionTag direction={item.direction} size="small" />
                    <Text style={styles.recentTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                  </View>
                </Pressable>
              </Animated.View>
            ))}
          </ScrollView>
        </Animated.View>

        {/* Trending */}
        <Animated.View entering={FadeInDown.delay(600).springify()}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Text style={styles.sectionTitle}>Trending This Week</Text>
              <Sparkle size={16} color={colors.metallic.gold} weight="fill" />
            </View>
          </View>

          {trendingLooks.map((item, index) => (
            <Animated.View
              key={item.id}
              entering={FadeInDown.delay(650 + index * 100).springify()}
            >
              <GlassCard
                style={styles.trendingCard}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
              >
                <View style={styles.trendingContent}>
                  <View style={styles.trendingImagePlaceholder}>
                    <ImageSquare size={32} color={colors.text.tertiary} weight="thin" />
                  </View>
                  <View style={styles.trendingInfo}>
                    <Text style={styles.trendingTitle}>{item.title}</Text>
                    <DirectionTag direction={item.direction} size="small" />
                  </View>
                  <View style={styles.trendingAction}>
                    <Text style={styles.translateText}>Translate</Text>
                    <ArrowRight size={16} color={colors.accent.primary} />
                  </View>
                </View>
              </GlassCard>
            </Animated.View>
          ))}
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
    ...typography.headlineLarge,
    color: colors.text.primary,
    marginBottom: 4,
  },
  subtitle: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    marginBottom: 24,
  },
  uploadZone: {
    marginBottom: 20,
  },
  uploadContent: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  uploadIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.glass.bg,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.glass.border,
  },
  uploadTitle: {
    ...typography.headlineMedium,
    color: colors.text.primary,
    marginBottom: 8,
  },
  uploadSubtitle: {
    ...typography.labelSmall,
    color: colors.text.tertiary,
  },
  directionContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 32,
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
    ...typography.labelMedium,
    color: colors.text.tertiary,
  },
  seeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  seeAllText: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
  },
  recentScroll: {
    gap: 12,
    paddingRight: 20,
    marginBottom: 32,
  },
  recentCard: {
    width: 160,
    height: 200,
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: colors.bg.tertiary,
  },
  recentImagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.bg.secondary,
  },
  recentOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 12,
    backgroundColor: 'rgba(10, 10, 15, 0.8)',
  },
  recentTitle: {
    ...typography.headlineSmall,
    color: colors.text.primary,
    marginTop: 6,
  },
  trendingCard: {
    marginBottom: 12,
  },
  trendingContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trendingImagePlaceholder: {
    width: 60,
    height: 60,
    borderRadius: radius.md,
    backgroundColor: colors.bg.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  trendingInfo: {
    flex: 1,
    gap: 6,
  },
  trendingTitle: {
    ...typography.headlineMedium,
    color: colors.text.primary,
  },
  trendingAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  translateText: {
    ...typography.labelLarge,
    color: colors.accent.primary,
  },
});
