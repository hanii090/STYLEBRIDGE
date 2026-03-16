// app/(tabs)/index.tsx - Screenshot Try-On home screen
import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  Alert,
  ScrollView,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImageManipulator from 'expo-image-manipulator';
import { Camera, GalleryIcon, Check } from '../../icons';
import { colors } from '../../theme/colors';
import { typography, fonts } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { useStore } from '../../store/useStore';
import { usePurchases } from '../../hooks/usePurchases';
import { requestMediaLibraryPermission, requestCameraPermission } from '../../services/imageUtils';

async function pickBase64(useCamera: boolean, allowCrop = true): Promise<string | null> {
  const ok = useCamera
    ? await requestCameraPermission()
    : await requestMediaLibraryPermission();
  if (!ok) return null;
  const opts: ImagePicker.ImagePickerOptions = {
    mediaTypes: 'images',
    allowsEditing: allowCrop,
    quality: 0.7,
    base64: true,
    ...(allowCrop ? { aspect: [3, 4] as [number, number] } : {}),
  };
  const result = useCamera
    ? await ImagePicker.launchCameraAsync(opts)
    : await ImagePicker.launchImageLibraryAsync(opts);
  if (result.canceled || !result.assets[0].base64) return null;
  // Compress large images to avoid API payload issues
  const b64 = result.assets[0].base64;
  if (b64.length > 2 * 1024 * 1024) {
    try {
      const compressed = await ImageManipulator.manipulateAsync(
        result.assets[0].uri,
        [{ resize: { width: 1024 } }],
        { compress: 0.65, format: ImageManipulator.SaveFormat.JPEG, base64: true }
      );
      return compressed.base64 ?? b64;
    } catch { return b64; }
  }
  return b64;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setPendingTryOn } = useStore();
  const { canTryOn, isPro, dailyUsed, recordUsage } = usePurchases();

  const [screenshotB64, setScreenshotB64] = useState<string | null>(null);
  const [userPhotoB64, setUserPhotoB64] = useState<string | null>(null);
  const hasAnimated = useRef(false);
  const entering = hasAnimated.current ? undefined : FadeInDown.delay(100).duration(600).easing(Easing.out(Easing.cubic));
  const enteringUp = hasAnimated.current ? undefined : FadeInUp.delay(500).duration(600).easing(Easing.out(Easing.cubic));
  if (!hasAnimated.current) hasAnimated.current = true;

  const canGenerate = !!(screenshotB64 && userPhotoB64);

  const pickScreenshot = async (useCamera = false) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const b64 = await pickBase64(useCamera, false);
    if (b64) setScreenshotB64(b64);
  };

  const pickYourPhoto = async (useCamera = false) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const b64 = await pickBase64(useCamera, false);
    if (b64) setUserPhotoB64(b64);
  };

  const handleTryItOn = async () => {
    if (!canGenerate) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    if (!canTryOn) {
      router.push('/paywall' as any);
      return;
    }

    await recordUsage();
    setPendingTryOn({ userPhoto: userPhotoB64!, outfitPhoto: screenshotB64! });
    router.push('/tryon/processing' as any);
  };

  const freeRemaining = isPro ? null : Math.max(0, 1 - dailyUsed);

  const TAB_BAR_HEIGHT = 72;

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top }]}
      contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + TAB_BAR_HEIGHT + 24 }]}
      showsVerticalScrollIndicator={false}
      bounces={false}
    >
      {/* Header */}
      <Animated.View
        entering={entering}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>Jhalak</Text>
        {!isPro && (
          <Pressable style={styles.proBadge} onPress={() => router.push('/paywall' as any)} accessibilityLabel="Upgrade to Pro" accessibilityRole="button">
            <Text style={styles.proBadgeText}>
              {freeRemaining === 0 ? 'Upgrade' : `${freeRemaining} free left`}
            </Text>
          </Pressable>
        )}
      </Animated.View>

      {/* Hero label */}
      <Animated.View
        entering={entering}
        style={styles.hero}
      >
        <Text style={styles.heroTitle}>Try on any outfit{'\n'}from any screenshot</Text>
        <Text style={styles.heroSub}>
          Upload a TikTok or Instagram screenshot, then upload your photo — AI swaps the clothes onto you.
        </Text>
      </Animated.View>

      {/* Upload zones */}
      <Animated.View
        entering={entering}
        style={styles.zonesRow}
      >
        {/* Screenshot zone */}
        <UploadZone
          label="Screenshot"
          hint="Crop the outfit from TikTok, Instagram, or Pinterest"
          imageB64={screenshotB64}
          onGallery={() => pickScreenshot(false)}
          onCamera={() => pickScreenshot(true)}
        />
        {/* Your photo zone */}
        <UploadZone
          label="Your Photo"
          hint="Full body, front-facing, good lighting, plain background"
          imageB64={userPhotoB64}
          onGallery={() => pickYourPhoto(false)}
          onCamera={() => pickYourPhoto(true)}
        />
      </Animated.View>

      {/* CTA */}
      <Animated.View
        entering={enteringUp}
        style={styles.ctaContainer}
      >
        <Pressable
          style={[styles.ctaBtn, !canGenerate && styles.ctaBtnDisabled]}
          onPress={handleTryItOn}
          disabled={!canGenerate}
          accessibilityLabel={canGenerate ? 'Try it on' : 'Upload both photos to continue'}
          accessibilityRole="button"
        >
          <LinearGradient
            colors={canGenerate
              ? [colors.accent.gradient1, colors.accent.gradient2]
              : [colors.bg.tertiary, colors.bg.tertiary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.ctaGradient}
          >
            <Text style={[styles.ctaText, !canGenerate && styles.ctaTextDisabled]}>
              {canGenerate ? 'Try It On  →' : 'Upload both photos to continue'}
            </Text>
          </LinearGradient>
        </Pressable>

        {!isPro && freeRemaining !== null && freeRemaining > 0 && (
          <Text style={styles.freeNote}>
            {freeRemaining} free try-on left today · <Text style={styles.freeNoteLink} onPress={() => router.push('/paywall' as any)}>Go Pro for unlimited</Text>
          </Text>
        )}
      </Animated.View>
    </ScrollView>
  );
}

const UploadZone = React.memo(function UploadZone({
  label,
  hint,
  imageB64,
  onGallery,
  onCamera,
}: {
  label: string;
  hint: string;
  imageB64: string | null;
  onGallery: () => void;
  onCamera: () => void;
}) {
  return (
    <View style={styles.zoneWrapper}>
      <Text style={styles.zoneLabel}>{label}</Text>
      <Pressable style={[styles.zoneCard, imageB64 && styles.zoneCardFilled]} onPress={onGallery} accessibilityLabel={`Pick ${label} from gallery`} accessibilityRole="button">
        {imageB64 ? (
          <>
            <Image
              source={{ uri: `data:image/jpeg;base64,${imageB64}` }}
              style={styles.zoneImage}
              resizeMode="cover"
            />
            <View style={styles.zoneCheck}>
              <Check size={14} color={colors.text.inverse} weight="bold" />
            </View>
          </>
        ) : (
          <View style={styles.zonePlaceholder}>
            <GalleryIcon size={28} color={colors.text.tertiary} />
            <Text style={styles.zonePlaceholderText}>Gallery</Text>
          </View>
        )}
      </Pressable>
      <Pressable style={styles.zoneCameraBtn} onPress={onCamera} accessibilityLabel={`Take ${label} with camera`} accessibilityRole="button">
        <Text style={styles.zoneCameraBtnText}>Use Camera</Text>
      </Pressable>
      <Text style={styles.zoneHint}>{hint}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  scrollContent: {
    paddingHorizontal: 20,
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
    paddingTop: 8,
  },
  headerTitle: {
    fontFamily: fonts.logo.regular,
    fontSize: 24,
    color: colors.accent.primary,
    letterSpacing: 0.5,
  },
  proBadge: {
    backgroundColor: colors.accent.muted,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.accent.primary + '40',
  },
  proBadgeText: {
    ...typography.labelSmall,
    color: colors.accent.primary,
    fontFamily: 'DMSans_600SemiBold',
  },
  hero: {
    marginBottom: 28,
    gap: 8,
  },
  heroTitle: {
    ...typography.displaySmall,
    color: colors.text.primary,
    lineHeight: 36,
  },
  heroSub: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    lineHeight: 22,
  },
  zonesRow: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 20,
  },
  zoneWrapper: {
    flex: 1,
    gap: 6,
  },
  zoneLabel: {
    ...typography.labelMedium,
    color: colors.text.primary,
  },
  zoneCard: {
    height: 240,
    borderRadius: radius.xl,
    backgroundColor: colors.card.bg,
    borderWidth: 2,
    borderColor: colors.card.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  zoneCardFilled: {
    borderStyle: 'solid',
    borderColor: colors.accent.primary,
  },
  zoneImage: {
    width: '100%',
    height: '100%',
  },
  zoneCheck: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.accent.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  zonePlaceholder: {
    alignItems: 'center',
    gap: 6,
  },
  zonePlaceholderText: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
  },
  zoneCameraBtn: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.md,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  zoneCameraBtnText: {
    ...typography.labelSmall,
    color: colors.text.secondary,
  },
  zoneHint: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
    fontSize: 10,
    textAlign: 'center',
  },
  ctaContainer: {
    gap: 10,
    alignItems: 'center',
  },
  ctaBtn: {
    width: '100%',
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  ctaBtnDisabled: {
    opacity: 0.7,
  },
  ctaGradient: {
    paddingVertical: 18,
    alignItems: 'center',
  },
  ctaText: {
    ...typography.labelLarge,
    color: colors.text.inverse,
    fontSize: 16,
    letterSpacing: 0.3,
  },
  ctaTextDisabled: {
    color: colors.text.tertiary,
  },
  freeNote: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
    textAlign: 'center',
    fontSize: 11,
  },
  freeNoteLink: {
    color: colors.accent.primary,
    textDecorationLine: 'underline',
  },
});
