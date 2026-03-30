// app/(tabs)/tryon.tsx - Dedicated Virtual Try-On tab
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
  withDelay,
  interpolate,
  interpolateColor,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImageManipulator from 'expo-image-manipulator';
import {
  Camera, Check, Sparkle, Crown, Plus, CameraIcon, SelfieIcon, CloseIcon,
  type IconProps,
} from '../../icons';
import { colors } from '../../theme/colors';
import { typography, fonts } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { useStore } from '../../store/useStore';
import { usePurchases } from '../../hooks/usePurchases';
import { requestMediaLibraryPermission, requestCameraPermission } from '../../services/imageUtils';
import { useToast } from '../../components/ToastProvider';
import { track } from '../../services/analytics';

const { width: SCREEN_W } = Dimensions.get('window');
const ZONE_W = (SCREEN_W - 52) / 2;

async function pickBase64(
  useCamera: boolean,
  allowCrop = false,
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
    quality: 0.75,
    base64: true,
    ...(allowCrop ? { aspect: [3, 4] as [number, number] } : {}),
  };

  const result = useCamera
    ? await ImagePicker.launchCameraAsync(opts)
    : await ImagePicker.launchImageLibraryAsync(opts);

  if (result.canceled || !result.assets[0].base64) return null;

  const b64 = result.assets[0].base64;
  const sizeKB = b64.length / 1024;

  if (sizeKB > 10240) {
    onError?.('Image Too Large', 'Please select an image smaller than 10MB.');
    return null;
  }

  if (b64.length > 2 * 1024 * 1024) {
    try {
      onCompressionStart?.();
      const compressed = await ImageManipulator.manipulateAsync(
        result.assets[0].uri,
        [{ resize: { width: 1024 } }],
        { compress: 0.68, format: ImageManipulator.SaveFormat.JPEG, base64: true },
      );
      onCompressionEnd?.();
      return compressed.base64 ?? b64;
    } catch {
      onCompressionEnd?.();
      return b64;
    }
  }
  return b64;
}

export default function TryOnTab() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setPendingTryOn, preloadedOutfitUrl, setPreloadedOutfitUrl } = useStore();
  const { canTryOn, isPro, freeRemaining, creditBalance } = usePurchases();
  const toast = useToast();

  const [screenshotB64, setScreenshotB64] = useState<string | null>(null);
  const [userPhotoB64, setUserPhotoB64] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const hasAnimated = useRef(false);
  const entering = hasAnimated.current ? undefined : FadeInDown.delay(80).duration(500).easing(Easing.out(Easing.cubic));
  const enteringUp = hasAnimated.current ? undefined : FadeInUp.delay(420).duration(500).easing(Easing.out(Easing.cubic));
  if (!hasAnimated.current) hasAnimated.current = true;

  // Pick up outfit URL pre-loaded from Explore "Try On Yourself"
  useEffect(() => {
    if (!preloadedOutfitUrl) return;
    setPreloadedOutfitUrl(null);
    setIsCompressing(true);
    (async () => {
      try {
        const response = await fetch(preloadedOutfitUrl);
        const blob = await response.blob();
        const b64: string = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const result = reader.result as string;
            resolve(result.includes(',') ? result.split(',')[1] : result);
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        if (b64) setScreenshotB64(b64);
      } catch {
        // silently ignore — user can upload manually
      } finally {
        setIsCompressing(false);
      }
    })();
  }, [preloadedOutfitUrl]);

  const canGenerate = !!(screenshotB64 && userPhotoB64);

  // CTA press scale
  const ctaScale = useSharedValue(1);
  const ctaStyle = useAnimatedStyle(() => ({ transform: [{ scale: ctaScale.value }] }));

  // Idle shimmer on CTA when ready
  const ctaShimmer = useSharedValue(-SCREEN_W);
  useEffect(() => {
    if (!canGenerate) return;
    ctaShimmer.value = withDelay(
      400,
      withRepeat(
        withSequence(
          withTiming(SCREEN_W, { duration: 1200, easing: Easing.inOut(Easing.quad) }),
          withTiming(-SCREEN_W, { duration: 0 }),
          withTiming(-SCREEN_W, { duration: 2800 }),
        ),
        -1,
        false,
      ),
    );
  }, [canGenerate]);
  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: ctaShimmer.value }],
  }));

  const pickScreenshot = async (useCamera = false) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try {
      const b64 = await pickBase64(
        useCamera, false,
        () => setIsCompressing(true),
        () => setIsCompressing(false),
        (_, msg) => toast.warning(msg),
      );
      if (b64) setScreenshotB64(b64);
    } catch (e: any) {
      setIsCompressing(false);
      if (useCamera && e?.message?.includes('not available')) {
        toast.warning('Camera unavailable. Use gallery instead.', 'Camera Unavailable');
      }
    }
  };

  const pickYourPhoto = async (useCamera = false) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try {
      const b64 = await pickBase64(
        useCamera, false,
        () => setIsCompressing(true),
        () => setIsCompressing(false),
        (_, msg) => toast.warning(msg),
      );
      if (b64) setUserPhotoB64(b64);
    } catch (e: any) {
      setIsCompressing(false);
      if (useCamera && e?.message?.includes('not available')) {
        toast.warning('Camera unavailable. Use gallery instead.', 'Camera Unavailable');
      }
    }
  };

  const handleTryItOn = async () => {
    if (!canGenerate || isCompressing) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    ctaScale.value = withSequence(
      withSpring(0.96, { damping: 10 }),
      withSpring(1, { damping: 8 }),
    );
    if (!canTryOn) {
      router.push('/paywall' as any);
      return;
    }
    track('tryon_started', { source: 'screenshot_upload' });
    setPendingTryOn({ userPhoto: userPhotoB64!, outfitPhoto: screenshotB64! });
    router.push('/tryon/processing' as any);
  };

  const showFreeNote = !isPro && (freeRemaining > 0 || creditBalance > 0);
  const TAB_BAR_HEIGHT = 80;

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
          <Pressable
            style={styles.proBadge}
            onPress={() => router.push('/paywall' as any)}
            accessibilityLabel="Upgrade to Pro"
            accessibilityRole="button"
          >
            <LinearGradient
              colors={[colors.accent.gradient1, colors.accent.gradient2]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.proBadgeGradient}
            >
              <Crown size={12} color="#FFF" weight="fill" />
              <Text style={styles.proBadgeText}>
                {freeRemaining === 0 && creditBalance === 0
                  ? 'Go Pro'
                  : `${freeRemaining + creditBalance} left`}
              </Text>
            </LinearGradient>
          </Pressable>
        )}
      </Animated.View>

      {/* Hero text */}
      <Animated.View entering={entering} style={styles.hero}>
        <Text style={styles.heroTitle}>Try on any outfit</Text>
        <Text style={styles.heroTitleAccent}>from a screenshot</Text>
        <Text style={styles.heroSub}>
          See any Pakistani fashion piece on yourself before you buy. Screenshot from anywhere — TikTok, Instagram, brand websites.
        </Text>
        <View style={styles.heroQualityRow}>
          <View style={styles.heroQualityChip}>
            <Sparkle size={10} color={colors.accent.primary} weight="fill" />
            <Text style={styles.heroQualityText}>FAL.AI powered</Text>
          </View>
          <View style={styles.heroQualityChip}>
            <Check size={10} color={colors.semantic.success} weight="bold" />
            <Text style={[styles.heroQualityText, { color: colors.semantic.success }]}>Realistic results</Text>
          </View>
          <View style={styles.heroQualityChip}>
            <Camera size={10} color={colors.text.secondary} />
            <Text style={[styles.heroQualityText, { color: colors.text.secondary }]}>30 sec</Text>
          </View>
        </View>
      </Animated.View>

      {/* Step tracker */}
      <Animated.View entering={entering} style={styles.stepsRow}>
        <StepBadge num={1} done={!!screenshotB64} label="Screenshot" />
        <View style={[styles.stepLine, screenshotB64 && styles.stepLineDone]} />
        <StepBadge num={2} done={!!userPhotoB64} label="Your Photo" />
        <View style={[styles.stepLine, userPhotoB64 && styles.stepLineDone]} />
        <StepBadge num={3} done={canGenerate} label="Generate" isLast />
      </Animated.View>

      {/* Upload zones */}
      <Animated.View entering={entering} style={styles.zonesRow}>
        <UploadZone
          label="Outfit Screenshot"
          IconComponent={CameraIcon}
          hint="Full outfit visible"
          tip="TikTok, Instagram, Pinterest"
          imageB64={screenshotB64}
          onGallery={() => pickScreenshot(false)}
          onCamera={() => pickScreenshot(true)}
          onClear={() => setScreenshotB64(null)}
        />
        <UploadZone
          label="Your Photo"
          IconComponent={SelfieIcon}
          hint="Full body, front-facing"
          tip="Good lighting works best"
          imageB64={userPhotoB64}
          onGallery={() => pickYourPhoto(false)}
          onCamera={() => pickYourPhoto(true)}
          onClear={() => setUserPhotoB64(null)}
        />
      </Animated.View>

      {/* Compressing indicator */}
      {isCompressing && (
        <Animated.View entering={FadeInDown.duration(200)} style={styles.compressingBanner}>
          <Text style={styles.compressingText}>Optimising image…</Text>
        </Animated.View>
      )}

      {/* CTA */}
      <Animated.View entering={enteringUp} style={styles.ctaContainer}>
        <Animated.View style={ctaStyle}>
          <Pressable
            onPress={handleTryItOn}
            disabled={!canGenerate || isCompressing}
            accessibilityLabel={canGenerate ? 'Try it on' : 'Upload both photos to continue'}
            accessibilityRole="button"
          >
            <View style={[styles.ctaBtn, (!canGenerate || isCompressing) && styles.ctaBtnDisabled]}>
              {canGenerate && !isCompressing ? (
                <LinearGradient
                  colors={[colors.accent.gradient1, colors.accent.gradient2]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.ctaGradient}
                >
                  {/* Shimmer */}
                  <Animated.View style={[styles.ctaShimmer, shimmerStyle]} />
                  <Sparkle size={18} color="#FFF" weight="fill" />
                  <Text style={styles.ctaText}>Try It On</Text>
                </LinearGradient>
              ) : (
                <View style={[styles.ctaGradient, styles.ctaDisabledBg]}>
                  <Text style={[styles.ctaText, styles.ctaTextDisabled]}>
                    {isCompressing ? 'Processing…' : 'Upload both photos'}
                  </Text>
                </View>
              )}
            </View>
          </Pressable>
        </Animated.View>

        {showFreeNote && (
          <Pressable onPress={() => router.push('/paywall' as any)} style={styles.freeNoteBtn}>
            <Text style={styles.freeNote}>
              {freeRemaining > 0
                ? `${freeRemaining} free try-on${freeRemaining > 1 ? 's' : ''} remaining`
                : `${creditBalance} credits left`}
            </Text>
            <Text style={styles.freeNoteLink}> · Get more →</Text>
          </Pressable>
        )}
      </Animated.View>
    </ScrollView>
  );
}

// Step indicator badge
function StepBadge({ num, done, label, isLast }: { num: number; done: boolean; label: string; isLast?: boolean }) {
  const scale = useSharedValue(1);
  useEffect(() => {
    if (done) {
      scale.value = withSequence(
        withSpring(1.25, { damping: 8, stiffness: 200 }),
        withSpring(1, { damping: 10 }),
      );
    }
  }, [done]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <View style={styles.stepPill}>
      <Animated.View style={[styles.stepNum, done && styles.stepNumDone, style]}>
        {done
          ? (isLast
            ? <Sparkle size={10} color="#FFF" weight="fill" />
            : <Check size={10} color="#FFF" weight="bold" />)
          : <Text style={styles.stepNumText}>{num}</Text>}
      </Animated.View>
      <Text style={[styles.stepLabel, done && styles.stepLabelDone]}>{label}</Text>
    </View>
  );
}

// Upload zone
const UploadZone = React.memo(function UploadZone({
  label, IconComponent, hint, tip, imageB64, onGallery, onCamera, onClear,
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
  const borderAnim = useSharedValue(imageB64 ? 1 : 0);
  useEffect(() => {
    borderAnim.value = withTiming(imageB64 ? 1 : 0, { duration: imageB64 ? 300 : 200 });
  }, [imageB64]);
  const borderStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(borderAnim.value, [0, 1], [colors.card.border, colors.accent.primary]),
    borderWidth: interpolate(borderAnim.value, [0, 1], [1.5, 2]),
  }));

  return (
    <View style={styles.zoneWrapper}>
      <Pressable
        style={({ pressed }) => [
          styles.zoneCard,
          pressed && styles.zoneCardPressed,
        ]}
        onPress={onGallery}
        accessibilityLabel={`Pick ${label} from gallery`}
        accessibilityRole="button"
      >
        <Animated.View style={[StyleSheet.absoluteFill, styles.zoneBorderLayer, borderStyle]} />
        {imageB64 ? (
          <>
            <Image
              source={{ uri: `data:image/jpeg;base64,${imageB64}` }}
              style={styles.zoneImage}
              resizeMode="cover"
            />
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.55)']}
              style={styles.zoneImageOverlay}
            />
            <View style={styles.zoneFilledLabel}>
              <Check size={11} color="#FFF" weight="bold" />
              <Text style={styles.zoneFilledText}>{label}</Text>
            </View>
            <Pressable
              style={styles.zoneClearBtn}
              onPress={onClear}
              hitSlop={14}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${label}`}
            >
              <CloseIcon size={13} color="#FFF" weight="bold" />
            </Pressable>
          </>
        ) : (
          <View style={styles.zonePlaceholder}>
            <View style={styles.zonePlaceholderIcon}>
              <IconComponent size={26} color={colors.accent.primary} weight="duotone" />
            </View>
            <Text style={styles.zonePlaceholderTitle}>{label}</Text>
            <Text style={styles.zonePlaceholderHint}>{hint}</Text>
            {tip && <Text style={styles.zoneTip}>{tip}</Text>}
            <View style={styles.zoneUploadBadge}>
              <Plus size={11} color={colors.accent.primary} weight="bold" />
              <Text style={styles.zoneUploadText}>Upload</Text>
            </View>
          </View>
        )}
      </Pressable>
      {!imageB64 && (
        <Pressable
          style={styles.zoneCameraBtn}
          onPress={onCamera}
          accessibilityLabel={`Take ${label} with camera`}
          accessibilityRole="button"
        >
          <Camera size={13} color={colors.text.secondary} />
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
    marginBottom: 24,
    paddingTop: 10,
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
    shadowOpacity: 0.25,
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
    color: '#FFF',
    letterSpacing: 0.5,
  },
  hero: {
    marginBottom: 18,
  },
  heroTitle: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    fontSize: 32,
    color: colors.text.primary,
    lineHeight: 38,
  },
  heroTitleAccent: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    fontSize: 32,
    color: colors.accent.primary,
    lineHeight: 38,
    marginBottom: 10,
  },
  heroSub: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    lineHeight: 22,
    marginTop: 6,
    marginBottom: 12,
  },
  heroQualityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  heroQualityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  heroQualityText: {
    fontSize: 10,
    fontFamily: 'DMSans_500Medium',
    color: colors.accent.primary,
    letterSpacing: 0.2,
  },
  stepsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.xl,
    paddingVertical: 13,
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
    fontSize: 10,
    fontFamily: 'DMSans_500Medium',
    color: colors.text.tertiary,
    letterSpacing: 0,
  },
  stepLabelDone: {
    color: colors.accent.primary,
    fontFamily: 'DMSans_600SemiBold',
  },
  stepLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: colors.card.border,
    marginHorizontal: 8,
    borderRadius: 1,
  },
  stepLineDone: {
    backgroundColor: colors.accent.primary,
    opacity: 0.5,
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
    height: 228,
    borderRadius: radius.xl,
    backgroundColor: colors.bg.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  zoneBorderLayer: {
    borderRadius: radius.xl,
    borderStyle: 'dashed',
    pointerEvents: 'none',
  },
  zoneCardPressed: {
    opacity: 0.84,
    transform: [{ scale: 0.98 }],
  },
  zoneImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  zoneImageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 64,
  },
  zoneFilledLabel: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  zoneFilledText: {
    fontSize: 10,
    fontFamily: 'DMSans_600SemiBold',
    color: '#FFF',
  },
  zoneClearBtn: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(0,0,0,0.48)',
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
    fontSize: 13,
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
    opacity: 0.75,
    marginTop: 1,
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
  compressingBanner: {
    backgroundColor: colors.card.bg,
    borderRadius: radius.lg,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.card.border,
    alignSelf: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  compressingText: {
    ...typography.bodySmall,
    color: colors.text.secondary,
    fontFamily: 'DMSans_500Medium',
  },
  ctaContainer: {
    gap: 12,
    alignItems: 'center',
  },
  ctaBtn: {
    width: SCREEN_W - 40,
    borderRadius: radius.xl,
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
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
    overflow: 'hidden',
  },
  ctaDisabledBg: {
    backgroundColor: colors.bg.tertiary,
  },
  ctaShimmer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 60,
    backgroundColor: 'rgba(255,255,255,0.18)',
    transform: [{ skewX: '-20deg' }],
  },
  ctaText: {
    fontFamily: 'DMSans_600SemiBold',
    color: '#FFF',
    fontSize: 17,
    letterSpacing: 0.3,
  },
  ctaTextDisabled: {
    color: colors.text.tertiary,
  },
  freeNoteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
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
});
