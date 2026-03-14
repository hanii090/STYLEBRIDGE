// app/tryon/index.tsx - Virtual try-on with outfit-description + photo-reference modes
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  Alert,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { requestCameraPermission, requestMediaLibraryPermission } from '../../services/imageUtils';
import * as Haptics from 'expo-haptics';
import {
  CaretLeft,
  UserFocus,
  TShirt,
  Check,
  Sparkle,
  Camera,
  GalleryIcon,
  ImageSquare,
} from '../../icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { Card, Button, Chip } from '../../components/ui';
import { useStore } from '../../store/useStore';
import { generateTryOn, generateTryOnFromImage } from '../../services/api';

type TryOnMode = 'translation' | 'photo';

async function pickImageWithPermission(useCamera: boolean): Promise<string | null> {
  const hasPermission = useCamera
    ? await requestCameraPermission()
    : await requestMediaLibraryPermission();
  if (!hasPermission) return null;

  const result = useCamera
    ? await ImagePicker.launchCameraAsync({ mediaTypes: 'images', allowsEditing: true, aspect: [3, 4], quality: 0.8, base64: true })
    : await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', allowsEditing: true, aspect: [3, 4], quality: 0.8, base64: true });
  return (!result.canceled && result.assets[0].base64) ? result.assets[0].base64 : null;
}

const bodyTypes = ['Slim', 'Regular', 'Athletic', 'Plus'];

export default function TryOnScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ outfitImageUrl?: string; outfitTitle?: string }>();
  const { userPhoto, setUserPhoto, tryOnOutfit, setTryOnResult, setTryOnAssessment } = useStore();
  const [mode, setMode] = useState<TryOnMode>(params.outfitImageUrl ? 'photo' : 'translation');
  const [selectedBodyType, setSelectedBodyType] = useState('Regular');
  const [isGenerating, setIsGenerating] = useState(false);
  const [outfitRefPhoto, setOutfitRefPhoto] = useState<string | null>(null);
  const [outfitRefUrl, setOutfitRefUrl] = useState<string | null>(params.outfitImageUrl || null);
  const [userPhotoLocal, setUserPhotoLocal] = useState<string | null>(null);

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleSelectUserPhoto = async (useCamera = false) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const b64 = await pickImageWithPermission(useCamera);
    if (!b64) return;
    if (mode === 'translation') {
      setUserPhoto(b64);
    } else {
      setUserPhotoLocal(b64);
    }
  };

  const handleSelectOutfitPhoto = async (useCamera = false) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const b64 = await pickImageWithPermission(useCamera);
    if (b64) {
      setOutfitRefPhoto(b64);
      setOutfitRefUrl(null);
    }
  };

  const fetchUrlAsBase64 = async (url: string): Promise<string | null> => {
    try {
      const result = await ImageManipulator.manipulateAsync(
        url,
        [{ resize: { width: 1024 } }],
        { format: ImageManipulator.SaveFormat.JPEG, base64: true, compress: 0.8 }
      );
      return result.base64 ?? null;
    } catch {
      return null;
    }
  };

  const handleGenerate = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setIsGenerating(true);

    const TIMEOUT_MS = 90_000;
    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      setIsGenerating(false);
      Alert.alert('Taking too long', 'The try-on is taking longer than expected. Please try again.');
    }, TIMEOUT_MS);

    try {
      if (mode === 'translation') {
        if (!userPhoto || !tryOnOutfit) { clearTimeout(timeoutId); setIsGenerating(false); return; }
        const outfitDescription = tryOnOutfit.translatedItems
          .map((item) => `${item.name} in color ${item.color}, by ${item.brand}`)
          .join('; ');
        const response = await generateTryOn({
          user_photo_base64: userPhoto,
          outfit_description: `${outfitDescription}. Body type: ${selectedBodyType}.`,
          outfit_items: tryOnOutfit.translatedItems.map((item) => item.name),
        });
        if (timedOut) return;
        setTryOnResult(response.generated_image_base64 || null);
        setTryOnAssessment(response.match_assessment || null);
      } else {
        let outfitB64 = outfitRefPhoto;
        if (!outfitB64 && outfitRefUrl) {
          outfitB64 = await fetchUrlAsBase64(outfitRefUrl);
        }
        if (!userPhotoLocal || !outfitB64) { clearTimeout(timeoutId); setIsGenerating(false); return; }
        const response = await generateTryOnFromImage({
          user_photo_base64: userPhotoLocal,
          outfit_image_base64: outfitB64,
        });
        if (timedOut) return;
        setTryOnResult(response.generated_image_base64 || null);
        setTryOnAssessment(response.match_assessment || null);
      }
      clearTimeout(timeoutId);
      if (!timedOut) router.push('/tryon/result');
    } catch (error) {
      clearTimeout(timeoutId);
      if (!timedOut) {
        setTryOnResult(null);
        setTryOnAssessment(null);
        router.push('/tryon/result');
      }
    } finally {
      if (!timedOut) setIsGenerating(false);
    }
  };

  const canGenerate = mode === 'translation'
    ? !!(userPhoto && tryOnOutfit)
    : !!(userPhotoLocal && (outfitRefPhoto || outfitRefUrl));

  const activeUserPhoto = mode === 'translation' ? userPhoto : userPhotoLocal;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable style={styles.backButton} onPress={handleBack}>
          <CaretLeft size={24} color={colors.text.primary} weight="bold" />
        </Pressable>
        <Text style={styles.headerTitle}>Virtual Try-On</Text>
        <View style={styles.headerRight} />
      </View>

      {/* Mode tabs */}
      <View style={styles.modeTabs}>
        <Pressable
          style={[styles.modeTab, mode === 'translation' && styles.modeTabActive]}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setMode('translation'); }}
        >
          <TShirt size={16} color={mode === 'translation' ? colors.accent.primary : colors.text.tertiary} weight={mode === 'translation' ? 'fill' : 'regular'} />
          <Text style={[styles.modeTabText, mode === 'translation' && styles.modeTabTextActive]}>From Translation</Text>
        </Pressable>
        <Pressable
          style={[styles.modeTab, mode === 'photo' && styles.modeTabActive]}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setMode('photo'); }}
        >
          <ImageSquare size={16} color={mode === 'photo' ? colors.accent.primary : colors.text.tertiary} weight={mode === 'photo' ? 'fill' : 'regular'} />
          <Text style={[styles.modeTabText, mode === 'photo' && styles.modeTabTextActive]}>From Photo</Text>
        </Pressable>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 120 }]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.delay(80).duration(320).easing(Easing.out(Easing.cubic))}>
          <Text style={styles.description}>
            {mode === 'translation'
              ? 'Upload your photo to try on the translated outfit'
              : 'Upload your photo + any outfit screenshot to see how it looks on you'}
          </Text>
        </Animated.View>

        {/* Photo cards */}
        <Animated.View entering={FadeInDown.delay(130).duration(320).easing(Easing.out(Easing.cubic))} style={styles.cardsContainer}>
          {/* User photo card */}
          <View style={styles.uploadCardWrapper}>
            <Text style={styles.cardLabel}>Your Photo</Text>
            <Pressable
              style={[styles.uploadCard, activeUserPhoto && styles.uploadCardActive]}
              onPress={() => handleSelectUserPhoto(false)}
            >
              {activeUserPhoto ? (
                <View style={styles.selectedPhotoContainer}>
                  <Image
                    source={{ uri: `data:image/jpeg;base64,${activeUserPhoto}` }}
                    style={styles.selectedPhoto}
                    resizeMode="cover"
                  />
                  <View style={styles.checkBadge}>
                    <Check size={14} color="#FFF" weight="bold" />
                  </View>
                </View>
              ) : (
                <View style={styles.uploadContent}>
                  <UserFocus size={32} color={colors.accent.primary} weight="duotone" />
                  <Text style={styles.uploadHint}>Gallery</Text>
                </View>
              )}
            </Pressable>
            <Pressable style={styles.cameraBtn} onPress={() => handleSelectUserPhoto(true)}>
              <Camera size={14} color={colors.text.secondary} />
              <Text style={styles.cameraBtnText}>Camera</Text>
            </Pressable>
          </View>

          {/* Outfit card */}
          <View style={styles.uploadCardWrapper}>
            <Text style={styles.cardLabel}>{mode === 'translation' ? 'Outfit' : 'Outfit Photo'}</Text>
            {mode === 'translation' ? (
              <View style={[styles.uploadCard, tryOnOutfit && styles.uploadCardSuccess]}>
                {tryOnOutfit ? (
                  <View style={styles.outfitContent}>
                    <View style={styles.outfitIconContainer}>
                      <TShirt size={32} color={colors.semantic.success} weight="fill" />
                    </View>
                    <Text style={styles.outfitTitle} numberOfLines={2}>{tryOnOutfit.title}</Text>
                    <Text style={styles.outfitItems}>{tryOnOutfit.translatedItems.length} items</Text>
                    <View style={styles.checkBadge}><Check size={14} color="#FFF" weight="bold" /></View>
                  </View>
                ) : (
                  <View style={styles.uploadContent}>
                    <TShirt size={32} color={colors.text.tertiary} weight="thin" />
                    <Text style={styles.uploadHint}>Analyze an outfit first</Text>
                  </View>
                )}
              </View>
            ) : (
              <Pressable
                style={[styles.uploadCard, (outfitRefPhoto || outfitRefUrl) && styles.uploadCardActive]}
                onPress={() => handleSelectOutfitPhoto(false)}
              >
                {outfitRefPhoto ? (
                  <View style={styles.selectedPhotoContainer}>
                    <Image source={{ uri: `data:image/jpeg;base64,${outfitRefPhoto}` }} style={styles.selectedPhoto} resizeMode="cover" />
                    <View style={styles.checkBadge}><Check size={14} color="#FFF" weight="bold" /></View>
                  </View>
                ) : outfitRefUrl ? (
                  <View style={styles.selectedPhotoContainer}>
                    <Image source={{ uri: outfitRefUrl }} style={styles.selectedPhoto} resizeMode="cover" />
                    <View style={styles.checkBadge}><Check size={14} color="#FFF" weight="bold" /></View>
                  </View>
                ) : (
                  <View style={styles.uploadContent}>
                    <GalleryIcon size={32} color={colors.accent.primary} />
                    <Text style={styles.uploadHint}>Screenshot / Photo</Text>
                  </View>
                )}
              </Pressable>
            )}
            {mode === 'photo' && (
              <Pressable style={styles.cameraBtn} onPress={() => handleSelectOutfitPhoto(true)}>
                <Camera size={14} color={colors.text.secondary} />
                <Text style={styles.cameraBtnText}>Camera</Text>
              </Pressable>
            )}
          </View>
        </Animated.View>

        {/* Body type */}
        <Animated.View entering={FadeInDown.delay(200).duration(320).easing(Easing.out(Easing.cubic))}>
          <Text style={styles.sectionLabel}>Body Type (optional)</Text>
          <View style={styles.bodyTypeContainer}>
            {bodyTypes.map((type) => (
              <Chip key={type} label={type} selected={selectedBodyType === type}
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSelectedBodyType(type); }}
                size="small"
              />
            ))}
          </View>
        </Animated.View>

        {/* Outfit items list (translation mode) */}
        {mode === 'translation' && tryOnOutfit && (
          <Animated.View entering={FadeInUp.delay(250).duration(320).easing(Easing.out(Easing.cubic))}>
            <Text style={styles.sectionLabel}>Outfit Items</Text>
            <Card variant="elevated" style={styles.outfitItemsContainer}>
              {tryOnOutfit.translatedItems.map((item) => (
                <View key={item.id} style={styles.outfitItemRow}>
                  <View style={[styles.itemColor, { backgroundColor: item.color }]} />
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
        entering={FadeInUp.delay(300).duration(320).easing(Easing.out(Easing.cubic))}
        style={[styles.bottomBar, { paddingBottom: insets.bottom + 16 }]}
      >
        <Button
          title={isGenerating ? 'Generating...' : 'Generate Try-On'}
          onPress={handleGenerate}
          disabled={!canGenerate || isGenerating}
          icon={<Sparkle size={18} color={colors.text.inverse} weight="fill" />}
          fullWidth
        />
      </Animated.View>

      {/* Generating overlay */}
      {isGenerating && (
        <Animated.View entering={FadeInDown.duration(220)} style={styles.generatingOverlay}>
          <View style={styles.generatingCard}>
            <Sparkle size={36} color={colors.accent.primary} weight="fill" />
            <Text style={styles.generatingTitle}>Creating your look…</Text>
            <Text style={styles.generatingSubtitle}>AI is styling your virtual try-on</Text>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.primary },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingBottom: 12,
  },
  backButton: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card.bg,
    justifyContent: 'center', alignItems: 'center',
  },
  headerTitle: { ...typography.headlineMedium, color: colors.text.primary },
  headerRight: { width: 44 },
  modeTabs: {
    flexDirection: 'row', marginHorizontal: 20, marginBottom: 8,
    backgroundColor: colors.bg.secondary, borderRadius: radius.lg, padding: 4, gap: 4,
  },
  modeTab: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 10, borderRadius: radius.md,
  },
  modeTabActive: { backgroundColor: colors.bg.primary, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
  modeTabText: { ...typography.labelMedium, color: colors.text.tertiary },
  modeTabTextActive: { color: colors.accent.primary },
  scrollView: { flex: 1 },
  content: { paddingHorizontal: 20 },
  description: {
    ...typography.bodyMedium, color: colors.text.secondary, textAlign: 'center', marginBottom: 20,
  },
  cardsContainer: { flexDirection: 'row', gap: 12, marginBottom: 28 },
  uploadCardWrapper: { flex: 1, gap: 6 },
  cardLabel: { ...typography.labelSmall, color: colors.text.tertiary },
  uploadCard: {
    height: 180, borderRadius: radius.xl, backgroundColor: colors.card.bg,
    borderWidth: 2, borderColor: colors.card.border, borderStyle: 'dashed',
    justifyContent: 'center', alignItems: 'center', overflow: 'hidden',
  },
  uploadCardActive: { borderColor: colors.accent.primary, borderStyle: 'solid' },
  uploadCardSuccess: { borderColor: colors.semantic.success, borderStyle: 'solid', backgroundColor: colors.semantic.success + '10' },
  uploadContent: { alignItems: 'center', gap: 6 },
  uploadHint: { ...typography.bodySmall, color: colors.text.tertiary, textAlign: 'center', paddingHorizontal: 8 },
  cameraBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, justifyContent: 'center', paddingVertical: 2 },
  cameraBtnText: { ...typography.labelSmall, color: colors.text.secondary },
  selectedPhotoContainer: { width: '100%', height: '100%', position: 'relative' },
  selectedPhoto: { width: '100%', height: '100%', borderRadius: radius.xl - 2 },
  checkBadge: {
    position: 'absolute', top: 8, right: 8, width: 24, height: 24, borderRadius: 12,
    backgroundColor: colors.semantic.success, justifyContent: 'center', alignItems: 'center',
  },
  outfitContent: {
    alignItems: 'center', gap: 8, position: 'relative', width: '100%', height: '100%',
    padding: 16, justifyContent: 'center',
  },
  outfitIconContainer: {
    width: 56, height: 56, borderRadius: 28, backgroundColor: colors.semantic.success + '20',
    justifyContent: 'center', alignItems: 'center',
  },
  outfitTitle: { ...typography.headlineSmall, color: colors.text.primary, textAlign: 'center' },
  outfitItems: { ...typography.bodySmall, color: colors.text.tertiary },
  sectionLabel: { ...typography.labelMedium, color: colors.text.tertiary, marginBottom: 12 },
  bodyTypeContainer: { flexDirection: 'row', gap: 8, marginBottom: 28, flexWrap: 'wrap' },
  outfitItemsContainer: { padding: 16, gap: 12 },
  outfitItemRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  itemColor: { width: 28, height: 28, borderRadius: 8 },
  itemName: { ...typography.bodyMedium, color: colors.text.primary, flex: 1 },
  itemBrand: { ...typography.bodySmall, color: colors.text.tertiary },
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: 20, paddingTop: 16,
    backgroundColor: colors.bg.primary, borderTopWidth: 1, borderTopColor: colors.card.border,
  },
  generatingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(250,247,240,0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  generatingCard: {
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 40,
  },
  generatingTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text.primary,
    textAlign: 'center',
  },
  generatingSubtitle: {
    fontSize: 14,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
});
