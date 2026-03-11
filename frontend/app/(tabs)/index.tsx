// app/(tabs)/index.tsx - Home screen with clean design
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  RefreshControl,
  Modal,
  Alert,
} from 'react-native';
import Animated, { FadeInDown, FadeInRight, FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { BlurView } from 'expo-blur';
import {
  Camera,
  GalleryIcon,
  ArrowRight,
  Sparkle,
  Shuffle,
  CloseIcon,
} from '../../icons';
import { pickFromGallery, pickFromCamera, isImageError } from '../../services/imageUtils';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, radius } from '../../theme/spacing';
import { Card, Chip, OutfitCard, Button, OutfitCardSkeleton } from '../../components/ui';
import { useStore, Direction } from '../../store/useStore';
import { demoTranslations, trendingLooks } from '../../constants/demo-data';
import { getRecentTranslations } from '../../services/api';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    selectedDirection,
    setSelectedDirection,
    recentTranslations,
    addRecentTranslation,
    currentUser,
  } = useStore();
  const [refreshing, setRefreshing] = useState(false);
  const [apiTranslations, setApiTranslations] = useState<any[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(true);

  const fetchRecent = async () => {
    try {
      const res = await getRecentTranslations(6);
      if (res.translations && res.translations.length > 0) {
        setApiTranslations(res.translations);
        res.translations.forEach((t: any) => addRecentTranslation(t));
      }
    } catch {
      // fall back to local store
    } finally {
      setLoadingRecent(false);
    }
  };

  useEffect(() => { fetchRecent(); }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const [showUploadModal, setShowUploadModal] = useState(false);

  const handleUpload = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowUploadModal(true);
  };

  const pickImage = async (source: 'gallery' | 'camera') => {
    setShowUploadModal(false);
    await new Promise(r => setTimeout(r, 200));
    const result = source === 'gallery' ? await pickFromGallery() : await pickFromCamera();
    if (isImageError(result)) {
      if (result.code !== 'CANCELLED') {
        Alert.alert('Upload failed', result.message);
      }
      return;
    }
    router.push({
      pathname: '/translate/analyzing',
      params: { imageBase64: result.base64 },
    });
  };

  const handleDirectionChange = (direction: Direction) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedDirection(direction);
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchRecent().then(() => setRefreshing(false)).catch(() => setRefreshing(false));
  };

  const displayTranslations = apiTranslations.length > 0
    ? apiTranslations
    : recentTranslations.length > 0
    ? recentTranslations
    : demoTranslations;

  const greetingName = currentUser?.name?.split(' ')[0] || '';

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
          <Text style={styles.greeting}>
            {getGreeting()}{greetingName ? `, ${greetingName}` : ''}
          </Text>
          <Text style={styles.subtitle}>
            What outfit are you translating today?
          </Text>
        </Animated.View>

        {/* Upload Zone */}
        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <Pressable
            onPress={handleUpload}
            style={({ pressed }) => [styles.uploadZone, pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] }]}
          >
            <View style={styles.uploadContent}>
              <View style={styles.uploadIconRow}>
                <View style={[styles.uploadIconBtn, styles.uploadIconBtnPrimary]}>
                  <Camera size={22} color="#FFF" weight="fill" />
                  <Text style={styles.uploadIconLabel}>Camera</Text>
                </View>
                <View style={styles.uploadIconBtn}>
                  <GalleryIcon size={22} color={colors.accent.primary} weight="regular" />
                  <Text style={[styles.uploadIconLabel, { color: colors.accent.primary }]}>Gallery</Text>
                </View>
              </View>
              <Text style={styles.uploadTitle}>Translate an outfit</Text>
              <Text style={styles.uploadSubtitle}>
                Tap to upload or take a photo — AI does the rest
              </Text>
            </View>
          </Pressable>
        </Animated.View>

        {/* Upload source modal */}
        <Modal
          visible={showUploadModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowUploadModal(false)}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setShowUploadModal(false)}>
            <Animated.View entering={FadeIn.springify()} style={styles.modalCard}>
              <Text style={styles.modalTitle}>Add an outfit photo</Text>
              <Pressable
                style={styles.modalOption}
                onPress={() => pickImage('camera')}
              >
                <View style={styles.modalOptionIcon}>
                  <Camera size={22} color={colors.accent.primary} weight="fill" />
                </View>
                <View style={styles.modalOptionText}>
                  <Text style={styles.modalOptionTitle}>Take a Photo</Text>
                  <Text style={styles.modalOptionSub}>Open camera now</Text>
                </View>
              </Pressable>
              <Pressable
                style={styles.modalOption}
                onPress={() => pickImage('gallery')}
              >
                <View style={styles.modalOptionIcon}>
                  <GalleryIcon size={22} color={colors.accent.primary} />
                </View>
                <View style={styles.modalOptionText}>
                  <Text style={styles.modalOptionTitle}>Choose from Gallery</Text>
                  <Text style={styles.modalOptionSub}>Pick from your camera roll</Text>
                </View>
              </Pressable>
              <Pressable style={styles.modalCancel} onPress={() => setShowUploadModal(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
            </Animated.View>
          </Pressable>
        </Modal>

        {/* Daily Suggestion Banner */}
        <Animated.View entering={FadeInDown.delay(260).springify()} style={styles.dailyBanner}>
          <View style={styles.dailyBannerContent}>
            <View style={styles.dailyBannerLeft}>
              <Shuffle size={20} color={colors.metallic.gold} weight="duotone" />
              <View>
                <Text style={styles.dailyBannerTitle}>Today's Outfit Idea</Text>
                <Text style={styles.dailyBannerSub}>Let AI style you for the day</Text>
              </View>
            </View>
            <Pressable
              style={styles.dailyBannerBtn}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/outfits/generate'); }}
            >
              <Text style={styles.dailyBannerBtnText}>Generate</Text>
              <ArrowRight size={14} color={colors.accent.primary} />
            </Pressable>
          </View>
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
            {loadingRecent && apiTranslations.length === 0 ? (
              [1, 2, 3].map((i) => (
                <Animated.View key={i} entering={FadeInRight.delay(450 + i * 80).springify()}>
                  <OutfitCardSkeleton />
                </Animated.View>
              ))
            ) : (
              displayTranslations.slice(0, 4).map((item, index) => (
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
              ))
            )}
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
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.accent.primary + '30',
    borderStyle: 'dashed',
    padding: 20,
  },
  uploadContent: {
    alignItems: 'center',
    gap: 8,
  },
  uploadIconRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 4,
  },
  uploadIconBtn: {
    width: 68,
    height: 68,
    borderRadius: radius.lg,
    backgroundColor: colors.bg.tertiary,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  uploadIconBtnPrimary: {
    backgroundColor: colors.accent.primary,
    borderColor: colors.accent.primary,
  },
  uploadIconLabel: {
    ...typography.labelSmall,
    color: '#FFF',
    letterSpacing: 0.3,
  },
  uploadTitle: {
    ...typography.headlineMedium,
    color: colors.text.primary,
  },
  uploadSubtitle: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(74,73,71,0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.bg.primary,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingBottom: 40,
    gap: 4,
  },
  modalTitle: {
    ...typography.headlineLarge,
    color: colors.text.primary,
    marginBottom: 16,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: radius.lg,
    backgroundColor: colors.bg.secondary,
    marginBottom: 10,
  },
  modalOptionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.accent.muted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOptionText: { flex: 1 },
  modalOptionTitle: { ...typography.headlineSmall, color: colors.text.primary },
  modalOptionSub: { ...typography.bodySmall, color: colors.text.tertiary, marginTop: 2 },
  modalCancel: {
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 4,
  },
  modalCancelText: { ...typography.bodyMedium, color: colors.text.secondary },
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
  dailyBanner: {
    backgroundColor: colors.metallic.gold + '18',
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.metallic.gold + '40',
    padding: 14,
    marginBottom: 28,
  },
  dailyBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dailyBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  dailyBannerTitle: {
    ...typography.headlineSmall,
    color: colors.text.primary,
  },
  dailyBannerSub: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
  },
  dailyBannerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.accent.primary + '50',
  },
  dailyBannerBtnText: {
    ...typography.labelLarge,
    color: colors.accent.primary,
    fontSize: 13,
  },
});
