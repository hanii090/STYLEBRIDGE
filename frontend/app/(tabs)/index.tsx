// app/(tabs)/index.tsx - Screenshot Try-On home screen (modernized)
import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  ScrollView,
  Dimensions,
} from 'react-native';
import Animated, {
  FadeInDown,
  FadeInUp,
  Easing,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  withSpring,
  interpolate,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImageManipulator from 'expo-image-manipulator';
import { Camera, Check, Sparkle, Crown, Plus, CameraIcon, SelfieIcon, CloseIcon, type IconProps } from '../../icons';
import { colors } from '../../theme/colors';
import { typography, fonts } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { useStore } from '../../store/useStore';
import { usePurchases } from '../../hooks/usePurchases';
import { requestMediaLibraryPermission, requestCameraPermission } from '../../services/imageUtils';
import { useToast } from '../../components/ToastProvider';

const { width: SCREEN_W } = Dimensions.get('window');
const ZONE_W = (SCREEN_W - 52) / 2;

async function pickBase64(
  useCamera: boolean,
  allowCrop = true,
  onCompressionStart?: () => void,
  onCompressionEnd?: () => void,
  onError?: (title: string, message: string) => void,
): Promise<string | null> {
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

  const b64 = result.assets[0].base64;
  const sizeKB = b64.length / 1024;

  // Validate image size (max 10MB)
  if (sizeKB > 10240) {
    onError?.('Image Too Large', 'Please select an image smaller than 10MB.');
    return null;
  }

  // Compress if over 2MB
  if (b64.length > 2 * 1024 * 1024) {
    try {
      onCompressionStart?.();
      const compressed = await ImageManipulator.manipulateAsync(
        result.assets[0].uri,
        [{ resize: { width: 1024 } }],
        { compress: 0.65, format: ImageManipulator.SaveFormat.JPEG, base64: true }
      );
      onCompressionEnd?.();
      return compressed.base64 ?? b64;
    } catch (err) {
      onCompressionEnd?.();
      console.warn('Compression failed:', err);
      return b64;
    }
  }

  return b64;
}

function PulsingDot({ delay = 0 }: { delay?: number }) {
  const scale = useSharedValue(1);
  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1.4, { duration: 1200, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false,
    );
  }, []);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: interpolate(scale.value, [1, 1.4], [0.5, 0.2]),
  }));
  return <Animated.View style={[styles.pulsingDot, style]} />;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setPendingTryOn } = useStore();
  const { canTryOn, isPro, freeRemaining, creditBalance } = usePurchases();
  const toast = useToast();

  const [screenshotB64, setScreenshotB64] = useState<string | null>(null);
  const [userPhotoB64, setUserPhotoB64] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const hasAnimated = useRef(false);
  const entering = hasAnimated.current ? undefined : FadeInDown.delay(100).duration(600).easing(Easing.out(Easing.cubic));
  const enteringUp = hasAnimated.current ? undefined : FadeInUp.delay(500).duration(600).easing(Easing.out(Easing.cubic));
  if (!hasAnimated.current) hasAnimated.current = true;

  const canGenerate = !!(screenshotB64 && userPhotoB64);

  // CTA button press animation
  const ctaScale = useSharedValue(1);
  const ctaAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ctaScale.value }],
  }));

  const pickScreenshot = async (useCamera = false) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const b64 = await pickBase64(
        useCamera,
        false,
        () => setIsCompressing(true),
        () => setIsCompressing(false),
        (title, msg) => toast.warning(msg, title),
      );
      if (b64) setScreenshotB64(b64);
    } catch (e: any) {
      setIsCompressing(false);
      if (useCamera && e?.message?.includes('not available')) {
        toast.warning('Camera is not available on this device. Please use the gallery instead.', 'Camera Unavailable');
      } else {
        console.warn('Image pick error:', e);
      }
    }
  };

  const pickYourPhoto = async (useCamera = false) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const b64 = await pickBase64(
        useCamera,
        false,
        () => setIsCompressing(true),
        () => setIsCompressing(false),
        (title, msg) => toast.warning(msg, title),
      );
      if (b64) setUserPhotoB64(b64);
    } catch (e: any) {
      setIsCompressing(false);
      if (useCamera && e?.message?.includes('not available')) {
        toast.warning('Camera is not available on this device. Please use the gallery instead.', 'Camera Unavailable');
      } else {
        console.warn('Image pick error:', e);
      }
    }
  };

  const handleTryItOn = async () => {
    if (!canGenerate) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    ctaScale.value = withSequence(
      withSpring(0.95, { damping: 10 }),
      withSpring(1, { damping: 8 }),
    );

    if (!canTryOn) {
      router.push('/paywall' as any);
      return;
    }

    setPendingTryOn({ userPhoto: userPhotoB64!, outfitPhoto: screenshotB64! });
    router.push('/tryon/processing' as any);
  };

  const showFreeNote = !isPro && (freeRemaining > 0 || creditBalance > 0);

  const TAB_BAR_HEIGHT = 72;

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top }]}
      contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + TAB_BAR_HEIGHT + 24 }]}
      showsVerticalScrollIndicator={false}
      bounces={false}
    >
      {/* Header */}
      <Animated.View entering={entering} style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Zeba</Text>
          {isPro && (
            <View style={styles.proActiveBadge}>
              <Crown size={10} color={colors.metallic.gold} weight="fill" />
              <Text style={styles.proActiveText}>PRO</Text>
            </View>
          )}
        </View>
        {!isPro && (
          <Pressable style={styles.proBadge} onPress={() => router.push('/paywall' as any)} accessibilityLabel="Upgrade to Pro" accessibilityRole="button">
            <LinearGradient
              colors={[colors.accent.gradient1, colors.accent.gradient2]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.proBadgeGradient}
            >
              <Crown size={12} color={colors.text.inverse} weight="fill" />
              <Text style={styles.proBadgeText}>
                {freeRemaining === 0 && creditBalance === 0 ? 'Go Pro' : `${freeRemaining + creditBalance} left`}
              </Text>
            </LinearGradient>
          </Pressable>
        )}
      </Animated.View>

      {/* Hero */}
      <Animated.View entering={entering} style={styles.hero}>
        <Text style={styles.heroTitle}>Try on any outfit</Text>
        <Text style={styles.heroTitleAccent}>from a screenshot</Text>
        <Text style={styles.heroSub}>
          Screenshot from TikTok or Instagram, upload your photo, and see the outfit on you in seconds.
        </Text>
      </Animated.View>

      {/* Step indicators */}
      <Animated.View entering={entering} style={styles.stepsRow}>
        <View style={styles.stepPill}>
          <View style={[styles.stepNum, screenshotB64 && styles.stepNumDone]}>
            {screenshotB64 ? <Check size={10} color={colors.text.inverse} weight="bold" /> : <Text style={styles.stepNumText}>1</Text>}
          </View>
          <Text style={[styles.stepLabel, screenshotB64 && styles.stepLabelDone]}>Screenshot</Text>
        </View>
        <View style={styles.stepDivider} />
        <View style={styles.stepPill}>
          <View style={[styles.stepNum, userPhotoB64 && styles.stepNumDone]}>
            {userPhotoB64 ? <Check size={10} color={colors.text.inverse} weight="bold" /> : <Text style={styles.stepNumText}>2</Text>}
          </View>
          <Text style={[styles.stepLabel, userPhotoB64 && styles.stepLabelDone]}>Your Photo</Text>
        </View>
        <View style={styles.stepDivider} />
        <View style={styles.stepPill}>
          <View style={[styles.stepNum, canGenerate && styles.stepNumDone]}>
            {canGenerate ? <Sparkle size={10} color={colors.text.inverse} weight="fill" /> : <Text style={styles.stepNumText}>3</Text>}
          </View>
          <Text style={[styles.stepLabel, canGenerate && styles.stepLabelDone]}>Generate</Text>
        </View>
      </Animated.View>

      {/* Upload zones */}
      <Animated.View entering={entering} style={styles.zonesRow}>
        <UploadZone
          label="Outfit Screenshot"
          IconComponent={CameraIcon}
          hint="Clear, full outfit visible"
          tip="Best: single outfit on plain background"
          imageB64={screenshotB64}
          onGallery={() => pickScreenshot(false)}
          onCamera={() => pickScreenshot(true)}
          onClear={() => setScreenshotB64(null)}
        />
        <UploadZone
          label="Your Photo"
          IconComponent={SelfieIcon}
          hint="Full body, front-facing"
          tip="Best: good lighting, simple background"
          imageB64={userPhotoB64}
          onGallery={() => pickYourPhoto(false)}
          onCamera={() => pickYourPhoto(true)}
          onClear={() => setUserPhotoB64(null)}
        />
      </Animated.View>

      {/* Compression Indicator */}
      {isCompressing && (
        <Animated.View entering={FadeInDown.duration(200)} style={styles.compressingOverlay}>
          <View style={styles.compressingCard}>
            <Text style={styles.compressingText}>Optimizing image...</Text>
          </View>
        </Animated.View>
      )}

      {/* CTA */}
      <Animated.View entering={enteringUp} style={styles.ctaContainer}>
        <Pressable
          onPress={handleTryItOn}
          disabled={!canGenerate || isCompressing}
          style={styles.ctaPressable}
          accessibilityLabel={canGenerate ? 'Try it on' : 'Upload both photos to continue'}
          accessibilityRole="button"
        >
          <Animated.View style={[styles.ctaBtn, (!canGenerate || isCompressing) && styles.ctaBtnDisabled, ctaAnimStyle]}>
            <LinearGradient
              colors={canGenerate && !isCompressing
                ? [colors.accent.gradient1, colors.accent.gradient2]
                : [colors.bg.tertiary, colors.bg.tertiary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.ctaGradient}
            >
              {canGenerate && !isCompressing && <Sparkle size={18} color={colors.text.inverse} weight="fill" />}
              <Text style={[styles.ctaText, (!canGenerate || isCompressing) && styles.ctaTextDisabled]}>
                {isCompressing ? 'Processing...' : canGenerate ? 'Try It On' : 'Upload both photos'}
              </Text>
            </LinearGradient>
          </Animated.View>
        </Pressable>

        {showFreeNote && (
          <Pressable onPress={() => router.push('/paywall' as any)} style={styles.freeNoteBtn}>
            <Text style={styles.freeNote}>
              {freeRemaining > 0
                ? `${freeRemaining} free this month`
                : `${creditBalance} credits left`}
            </Text>
            <Text style={styles.freeNoteLink}>Get more →</Text>
          </Pressable>
        )}
      </Animated.View>
    </ScrollView>
  );
}

const UploadZone = React.memo(function UploadZone({
  label,
  IconComponent,
  hint,
  tip,
  imageB64,
  onGallery,
  onCamera,
  onClear,
}: {
  label: string;
  IconComponent: React.ComponentType<IconProps>;
  hint: string;
  tip?: string;
  imageB64: string | null;
  onGallery: () => void;
  onCamera: () => void;
  onClear: () => void;
}) {
  return (
    <View style={styles.zoneWrapper}>
      <Pressable
        style={({ pressed }) => [styles.zoneCard, imageB64 && styles.zoneCardFilled, pressed && styles.zoneCardPressed]}
        onPress={onGallery}
        accessibilityLabel={`Pick ${label} from gallery`}
        accessibilityRole="button"
      >
        {imageB64 ? (
          <>
            <Image
              source={{ uri: `data:image/jpeg;base64,${imageB64}` }}
              style={styles.zoneImage}
              resizeMode="cover"
            />
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.5)']}
              style={styles.zoneImageOverlay}
            />
            <View style={styles.zoneFilledLabel}>
              <Check size={12} color={colors.text.inverse} weight="bold" />
              <Text style={styles.zoneFilledText}>{label}</Text>
            </View>
            <Pressable style={styles.zoneClearBtn} onPress={onClear} hitSlop={12} accessibilityRole="button" accessibilityLabel={`Remove ${label}`}>
              <CloseIcon size={14} color={colors.text.inverse} weight="bold" />
            </Pressable>
          </>
        ) : (
          <View style={styles.zonePlaceholder}>
            <View style={styles.zonePlaceholderIcon}>
              <IconComponent size={28} color={colors.accent.primary} weight="duotone" />
            </View>
            <Text style={styles.zonePlaceholderTitle}>{label}</Text>
            <Text style={styles.zonePlaceholderHint}>{hint}</Text>
            {tip && <Text style={styles.zoneTip}>{tip}</Text>}
            <View style={styles.zoneUploadBadge}>
              <Plus size={12} color={colors.accent.primary} weight="bold" />
              <Text style={styles.zoneUploadText}>Upload</Text>
            </View>
          </View>
        )}
      </Pressable>
      {!imageB64 && (
        <Pressable style={styles.zoneCameraBtn} onPress={onCamera} accessibilityLabel={`Take ${label} with camera`} accessibilityRole="button">
          <Camera size={14} color={colors.text.secondary} />
          <Text style={styles.zoneCameraBtnText}>Camera</Text>
        </Pressable>
      )}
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
    marginBottom: 28,
    paddingTop: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    fontFamily: fonts.logo.regular,
    fontSize: 26,
    color: colors.accent.primary,
    letterSpacing: 0.5,
  },
  proActiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.metallic.gold + '18',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.metallic.gold + '30',
  },
  proActiveText: {
    fontSize: 9,
    fontFamily: 'DMSans_700Bold',
    color: colors.metallic.gold,
    letterSpacing: 1.5,
  },
  proBadge: {
    borderRadius: radius.full,
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  proBadgeGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  proBadgeText: {
    fontSize: 11,
    fontFamily: 'DMSans_700Bold',
    color: colors.text.inverse,
    letterSpacing: 0.5,
  },
  hero: {
    marginBottom: 20,
    gap: 2,
  },
  heroTitle: {
    ...typography.displayLarge,
    color: colors.text.primary,
    fontSize: 30,
    lineHeight: 36,
  },
  heroTitleAccent: {
    ...typography.displayLarge,
    color: colors.accent.primary,
    fontSize: 30,
    lineHeight: 36,
    marginBottom: 10,
  },
  heroSub: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    lineHeight: 22,
  },
  stepsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  stepPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.bg.tertiary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumDone: {
    backgroundColor: colors.accent.primary,
  },
  stepNumText: {
    fontSize: 10,
    fontFamily: 'DMSans_700Bold',
    color: colors.text.tertiary,
  },
  stepLabel: {
    ...typography.labelSmall,
    color: colors.text.tertiary,
    fontSize: 10,
    textTransform: 'none' as any,
    letterSpacing: 0,
  },
  stepLabelDone: {
    color: colors.accent.primary,
  },
  stepDivider: {
    width: 20,
    height: 1,
    backgroundColor: colors.card.border,
    marginHorizontal: 8,
  },
  pulsingDot: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.accent.primary,
  },
  zonesRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  zoneWrapper: {
    flex: 1,
    gap: 8,
  },
  zoneCard: {
    height: 220,
    borderRadius: radius.xl,
    backgroundColor: colors.card.bg,
    borderWidth: 1.5,
    borderColor: colors.card.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  zoneCardFilled: {
    borderStyle: 'solid',
    borderColor: colors.accent.primary,
    borderWidth: 2,
  },
  zoneCardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  zoneImage: {
    width: '100%',
    height: '100%',
  },
  zoneImageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 60,
  },
  zoneFilledLabel: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  zoneFilledText: {
    fontSize: 10,
    fontFamily: 'DMSans_600SemiBold',
    color: '#FFF',
    letterSpacing: 0.3,
  },
  zoneClearBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  zonePlaceholder: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  zonePlaceholderIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.accent.muted,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  zonePlaceholderTitle: {
    ...typography.headlineSmall,
    color: colors.text.primary,
    textAlign: 'center',
  },
  zonePlaceholderHint: {
    ...typography.caption,
    color: colors.text.tertiary,
    textAlign: 'center',
    lineHeight: 15,
  },
  zoneTip: {
    fontSize: 9,
    fontFamily: 'DMSans_400Regular',
    color: colors.accent.primary,
    textAlign: 'center',
    lineHeight: 12,
    opacity: 0.7,
    marginTop: 2,
  },
  zoneUploadBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
    backgroundColor: colors.accent.muted,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  zoneUploadText: {
    ...typography.labelSmall,
    color: colors.accent.primary,
    fontSize: 10,
    textTransform: 'none' as any,
    letterSpacing: 0.3,
    fontFamily: 'DMSans_600SemiBold',
  },
  zoneCameraBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  zoneCameraBtnText: {
    fontSize: 11,
    fontFamily: 'DMSans_500Medium',
    color: colors.text.secondary,
  },
  ctaContainer: {
    gap: 12,
    alignItems: 'center',
  },
  ctaPressable: {
    width: '100%',
  },
  ctaBtn: {
    width: '100%',
    borderRadius: radius.xl,
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  ctaBtnDisabled: {
    shadowOpacity: 0,
    elevation: 0,
  },
  ctaGradient: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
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
  freeNoteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  freeNote: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
    fontSize: 12,
  },
  freeNoteLink: {
    fontSize: 12,
    fontFamily: 'DMSans_600SemiBold',
    color: colors.accent.primary,
  },
  compressingOverlay: {
    position: 'absolute',
    top: '45%',
    left: '50%',
    transform: [{ translateX: -80 }, { translateY: -25 }],
    zIndex: 1000,
  },
  compressingCard: {
    backgroundColor: colors.card.bg,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.card.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  compressingText: {
    ...typography.bodyMedium,
    color: colors.text.primary,
  },
});
