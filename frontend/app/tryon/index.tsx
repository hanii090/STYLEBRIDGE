// app/tryon/index.tsx - Virtual try-on upload screen with warm design
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import {
  CaretLeft,
  UserFocus,
  TShirt,
  Check,
  Sparkle,
} from 'phosphor-react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, radius } from '../../theme/spacing';
import { Card, Button, Chip } from '../../components/ui';
import { useStore } from '../../store/useStore';
import { generateTryOn } from '../../services/api';

const bodyTypes = ['Slim', 'Regular', 'Athletic', 'Plus'];

export default function TryOnScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { userPhoto, setUserPhoto, tryOnOutfit, setTryOnResult } = useStore();
  const [selectedBodyType, setSelectedBodyType] = useState('Regular');
  const [isGenerating, setIsGenerating] = useState(false);

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleSelectUserPhoto = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setUserPhoto(result.assets[0].base64);
    }
  };

  const handleGenerate = async () => {
    if (!userPhoto || !tryOnOutfit) return;
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setIsGenerating(true);

    try {
      const outfitDescription = tryOnOutfit.translatedItems
        .map((item) => `${item.name} (${item.color})`)
        .join(', ');

      const response = await generateTryOn({
        user_photo_base64: userPhoto,
        outfit_description: outfitDescription,
        outfit_items: tryOnOutfit.translatedItems.map((item) => item.name),
      });

      if (response.success) {
        setTryOnResult(response.generated_image_base64 || null);
        router.push('/tryon/result');
      }
    } catch (error) {
      console.error('Try-on generation error:', error);
      // Navigate to result even on error (will show placeholder)
      setTryOnResult(null);
      router.push('/tryon/result');
    } finally {
      setIsGenerating(false);
    }
  };

  const canGenerate = userPhoto && tryOnOutfit;

  return (
    <View style={styles.container}>
      {/* Decorative circles */}
      <View style={[styles.circle, styles.circle1]} />
      <View style={[styles.circle, styles.circle2]} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable style={styles.backButton} onPress={handleBack}>
          <CaretLeft size={24} color={colors.text.primary} weight="bold" />
        </Pressable>
        <Text style={styles.headerTitle}>Virtual Try-On</Text>
        <Pressable
          style={styles.setupBtn}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/tryon/setup'); }}
        >
          <Sparkle size={18} color={colors.accent.primary} weight="duotone" />
        </Pressable>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 120 }]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <Text style={styles.description}>
            Upload your photo and see yourself in the translated outfit
          </Text>
        </Animated.View>

        {/* Photo selection cards */}
        <Animated.View
          entering={FadeInDown.delay(150).springify()}
          style={styles.cardsContainer}
        >
          {/* User Photo */}
          <Pressable
            style={[styles.uploadCard, userPhoto && styles.uploadCardActive]}
            onPress={handleSelectUserPhoto}
          >
            {userPhoto ? (
              <View style={styles.selectedPhotoContainer}>
                <Image
                  source={{ uri: `data:image/jpeg;base64,${userPhoto}` }}
                  style={styles.selectedPhoto}
                  resizeMode="cover"
                />
                <View style={styles.checkBadge}>
                  <Check size={14} color="#FFF" weight="bold" />
                </View>
              </View>
            ) : (
              <View style={styles.uploadContent}>
                <UserFocus size={36} color={colors.accent.primary} weight="duotone" />
                <Text style={styles.uploadLabel}>Your Photo</Text>
                <Text style={styles.uploadHint}>Tap to select</Text>
              </View>
            )}
          </Pressable>

          {/* Outfit */}
          <View
            style={[
              styles.uploadCard,
              tryOnOutfit && styles.uploadCardSuccess,
            ]}
          >
            {tryOnOutfit ? (
              <View style={styles.outfitContent}>
                <View style={styles.outfitIconContainer}>
                  <TShirt size={36} color={colors.semantic.success} weight="fill" />
                </View>
                <Text style={styles.outfitTitle} numberOfLines={2}>
                  {tryOnOutfit.title}
                </Text>
                <Text style={styles.outfitItems}>
                  {tryOnOutfit.translatedItems.length} items
                </Text>
                <View style={styles.checkBadge}>
                  <Check size={14} color="#FFF" weight="bold" />
                </View>
              </View>
            ) : (
              <View style={styles.uploadContent}>
                <TShirt size={36} color={colors.text.tertiary} weight="thin" />
                <Text style={styles.uploadLabel}>Outfit</Text>
                <Text style={styles.uploadHint}>Select from translations</Text>
              </View>
            )}
          </View>
        </Animated.View>

        {/* Body type selector */}
        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <Text style={styles.sectionLabel}>Body Type (optional)</Text>
          <View style={styles.bodyTypeContainer}>
            {bodyTypes.map((type) => (
              <Chip
                key={type}
                label={type}
                selected={selectedBodyType === type}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedBodyType(type);
                }}
                size="small"
              />
            ))}
          </View>
        </Animated.View>

        {/* Selected outfit details */}
        {tryOnOutfit && (
          <Animated.View entering={FadeInUp.delay(250).springify()}>
            <Text style={styles.sectionLabel}>Outfit Items</Text>
            <Card variant="elevated" style={styles.outfitItemsContainer}>
              {tryOnOutfit.translatedItems.map((item) => (
                <View key={item.id} style={styles.outfitItemRow}>
                  <View
                    style={[styles.itemColor, { backgroundColor: item.color }]}
                  />
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemBrand}>{item.brand}</Text>
                </View>
              ))}
            </Card>
          </Animated.View>
        )}
      </ScrollView>

      {/* Generate button */}
      <Animated.View
        entering={FadeInUp.delay(300).springify()}
        style={[styles.bottomBar, { paddingBottom: insets.bottom + 16 }]}
      >
        <Button
          title={isGenerating ? "Generating..." : "Generate Try-On"}
          onPress={handleGenerate}
          disabled={!canGenerate || isGenerating}
          icon={<Sparkle size={18} color={colors.text.inverse} weight="fill" />}
          fullWidth
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  circle: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: colors.neutral.sand,
    opacity: 0.4,
  },
  circle1: {
    width: 300,
    height: 300,
    top: -50,
    right: -100,
  },
  circle2: {
    width: 200,
    height: 200,
    bottom: 100,
    left: -80,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    ...typography.headlineMedium,
    color: colors.text.primary,
  },
  headerRight: {
    width: 44,
  },
  setupBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent.muted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
  },
  description: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  cardsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 32,
  },
  uploadCard: {
    flex: 1,
    height: 180,
    borderRadius: radius.xl,
    backgroundColor: colors.card.bg,
    borderWidth: 2,
    borderColor: colors.card.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  uploadCardActive: {
    borderColor: colors.accent.primary,
    borderStyle: 'solid',
  },
  uploadCardSuccess: {
    borderColor: colors.semantic.success,
    borderStyle: 'solid',
    backgroundColor: colors.semantic.success + '10',
  },
  uploadContent: {
    alignItems: 'center',
    gap: 8,
  },
  uploadLabel: {
    ...typography.headlineSmall,
    color: colors.text.primary,
  },
  uploadHint: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
  },
  selectedPhotoContainer: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  selectedPhoto: {
    width: '100%',
    height: '100%',
    borderRadius: radius.xl - 2,
  },
  checkBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.semantic.success,
    justifyContent: 'center',
    alignItems: 'center',
  },
  outfitContent: {
    alignItems: 'center',
    gap: 8,
    position: 'relative',
    width: '100%',
    height: '100%',
    padding: 16,
    justifyContent: 'center',
  },
  outfitIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.semantic.success + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  outfitTitle: {
    ...typography.headlineSmall,
    color: colors.text.primary,
    textAlign: 'center',
  },
  outfitItems: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
  },
  sectionLabel: {
    ...typography.labelMedium,
    color: colors.text.tertiary,
    marginBottom: 12,
  },
  bodyTypeContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 32,
  },
  outfitItemsContainer: {
    padding: 16,
    gap: 12,
  },
  outfitItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  itemColor: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  itemName: {
    ...typography.bodyMedium,
    color: colors.text.primary,
    flex: 1,
  },
  itemBrand: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 16,
    backgroundColor: colors.bg.primary,
    borderTopWidth: 1,
    borderTopColor: colors.card.border,
  },
});
