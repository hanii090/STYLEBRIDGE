// app/tryon/processing.tsx — Premium AI processing screen
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, Image } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  withDelay,
  withSpring,
  Easing,
  FadeInUp,
  FadeIn,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useStore, type SavedLook } from '../../store/useStore';
import { generateTryOnFromImage, analyzeOutfit, type OutfitAnalysis } from '../../services/api';
import { usePurchases } from '../../hooks/usePurchases';
import { saveLookToDisk, getLookUri } from '../../services/lookStorage';
import { colors } from '../../theme/colors';
import { track } from '../../services/analytics';
import { useToast } from '../../components/ToastProvider';

const { width: SW } = Dimensions.get('window');

const STEPS = [
  'Analysing your photos…',
  'Detecting outfit details…',
  'Mapping body proportions…',
  'Fitting clothes to you…',
  'Adjusting lighting & shadows…',
  'Refining fabric textures…',
  'Finalising your look…',
];

// Concentric pulsing ring
function PulseRing({ size, delay, color, thickness = 1 }: {
  size: number; delay: number; color: string; thickness?: number;
}) {
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      ),
    );
  }, []);
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 1], [0.08, 0.28]),
    transform: [{ scale: interpolate(pulse.value, [0, 1], [0.92, 1.08]) }],
  }));
  return (
    <Animated.View style={[{
      position: 'absolute',
      width: size, height: size, borderRadius: size / 2,
      borderWidth: thickness, borderColor: color,
    }, style]} />
  );
}

// Rotating dashed arc
function SpinArc({ size, duration, reverse = false }: { size: number; duration: number; reverse?: boolean }) {
  const rotation = useSharedValue(0);
  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(reverse ? -360 : 360, { duration, easing: Easing.linear }),
      -1,
      false,
    );
  }, []);
  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));
  return (
    <Animated.View style={[{
      position: 'absolute',
      width: size, height: size, borderRadius: size / 2,
      borderWidth: 1.5,
      borderColor: 'transparent',
      borderTopColor: colors.accent.primary,
      borderRightColor: colors.accent.primary + '40',
    }, style]} />
  );
}

// Scanning line animation
function ScanLine() {
  const y = useSharedValue(-60);
  useEffect(() => {
    y.value = withRepeat(
      withSequence(
        withTiming(60, { duration: 1800, easing: Easing.inOut(Easing.quad) }),
        withTiming(-60, { duration: 1800, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, []);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }],
  }));
  return (
    <Animated.View style={[styles.scanLine, style]}>
      <LinearGradient
        colors={['transparent', colors.accent.primary + '60', colors.accent.primary, colors.accent.primary + '60', 'transparent']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={{ flex: 1 }}
      />
    </Animated.View>
  );
}

export default function ProcessingScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { pendingTryOn, setPendingTryOn, setTryOnResult, setTryOnAssessment, addSavedLook } = useStore();
  const { recordUsage } = usePurchases();
  const toast = useToast();

  const stepIndex = useRef(0);
  const [currentStep, setCurrentStep] = React.useState(STEPS[0]);
  const [percentText, setPercentText] = React.useState('0%');
  const [outfitAnalysis, setOutfitAnalysis] = React.useState<OutfitAnalysis | null>(null);

  // Progress
  const progressWidth = useSharedValue(0);
  const progressStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value}%` as any,
  }));

  // Core dot pulse
  const corePulse = useSharedValue(1);
  useEffect(() => {
    corePulse.value = withRepeat(
      withSequence(
        withSpring(1.2, { damping: 6, stiffness: 120 }),
        withSpring(1, { damping: 8, stiffness: 100 }),
      ),
      -1,
      false,
    );
  }, []);
  const coreStyle = useAnimatedStyle(() => ({
    transform: [{ scale: corePulse.value }],
  }));

  useEffect(() => {
    progressWidth.value = withTiming(90, { duration: 65000, easing: Easing.bezierFn(0.08, 0.4, 0.15, 1) });

    const stepInterval = setInterval(() => {
      stepIndex.current = (stepIndex.current + 1) % STEPS.length;
      setCurrentStep(STEPS[stepIndex.current]);
    }, 3800);

    let pctVal = 0;
    const pctInterval = setInterval(() => {
      if (pctVal >= 90) { setPercentText('90%'); return; }
      const inc = Math.max(1, Math.floor((90 - pctVal) / 28));
      pctVal = Math.min(pctVal + inc, 90);
      setPercentText(`${pctVal}%`);
    }, 700);

    return () => { clearInterval(stepInterval); clearInterval(pctInterval); };
  }, []);

  useEffect(() => {
    if (!pendingTryOn) {
      router.replace('/');
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    const TIMEOUT_MS = 180_000;
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
      toast.error('Generation timed out. Try again with clearer photos.', 'Taking too long');
      setPendingTryOn(null);
      router.replace('/');
    }, TIMEOUT_MS);

    track('tryon_started');

    // Run outfit analysis in parallel (non-blocking — best effort)
    analyzeOutfit({ outfit_image_base64: pendingTryOn.outfitPhoto })
      .then((analysis) => { if (!cancelled) setOutfitAnalysis(analysis); })
      .catch(() => {});

    generateTryOnFromImage(
      { user_photo_base64: pendingTryOn.userPhoto, outfit_image_base64: pendingTryOn.outfitPhoto },
      controller.signal,
    )
      .then(async (res) => {
        if (timedOut || cancelled) return;
        clearTimeout(timer);
        const hasImage = !!(res.generated_image_base64 && res.generated_image_base64.length > 100);
        if (hasImage) {
          await recordUsage();
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          progressWidth.value = withTiming(100, { duration: 400 });
          setPercentText('100%');
          setTryOnResult(res.generated_image_base64);
          setTryOnAssessment(res.match_assessment ?? null);
          try {
            const id = Date.now().toString();
            const meta = await saveLookToDisk(id, res.generated_image_base64);
            addSavedLook({ id: meta.id, imageBase64: '', createdAt: meta.createdAt, fileUri: getLookUri(meta.id) });
          } catch {}
          track('tryon_completed', { auto_saved: 'true' });
          setPendingTryOn(null);
          setTimeout(() => router.replace('/tryon/result'), 500);
        } else {
          setTryOnResult(null);
          setTryOnAssessment(res.match_assessment ?? null);
          setPendingTryOn(null);
          router.replace('/tryon/result');
        }
      })
      .catch((err) => {
        if (timedOut || cancelled) return;
        clearTimeout(timer);
        track('tryon_failed', { reason: err?.message || 'unknown' });
        setTryOnResult(null);
        setTryOnAssessment(null);
        setPendingTryOn(null);
        router.replace('/tryon/result');
      });

    return () => { cancelled = true; clearTimeout(timer); controller.abort(); };
  }, []);

  const userThumb = pendingTryOn?.userPhoto
    ? `data:image/jpeg;base64,${pendingTryOn.userPhoto.slice(0, 200000)}`
    : null;
  const outfitThumb = pendingTryOn?.outfitPhoto
    ? `data:image/jpeg;base64,${pendingTryOn.outfitPhoto.slice(0, 200000)}`
    : null;

  return (
    <View style={[styles.container, { paddingTop: insets.top + 12 }]}>
      {/* Warm cream background */}
      <LinearGradient
        colors={['#FDFAF7', '#F8F3EE', '#F3EDE5']}
        style={StyleSheet.absoluteFill}
      />

      {/* Subtle radial glow */}
      <View style={styles.bgGlow} pointerEvents="none">
        <LinearGradient
          colors={[colors.accent.primary + '10', 'transparent']}
          style={{ flex: 1 }}
          start={{ x: 0.5, y: 0.5 }}
          end={{ x: 1, y: 1 }}
        />
      </View>

      {/* Top label */}
      <Animated.View entering={FadeIn.delay(100).duration(400)} style={styles.header}>
        <View style={styles.headerPill}>
          <View style={styles.headerDot} />
          <Text style={styles.headerLabel}>AI VIRTUAL TRY-ON</Text>
        </View>
      </Animated.View>

      {/* Center — photo thumbnails + AI orb */}
      <View style={styles.center}>
        {/* Photo pair */}
        <Animated.View entering={FadeInUp.delay(180).duration(480)} style={styles.thumbRow}>
          <PhotoThumb uri={outfitThumb} label="Outfit" />

          {/* Connection bridge */}
          <View style={styles.bridgeWrap}>
            <View style={styles.bridgeLine} />
            <SpinArc size={28} duration={1800} />
            <View style={[styles.bridgeLine, { marginLeft: 0 }]} />
          </View>

          <PhotoThumb uri={userThumb} label="You" />
        </Animated.View>

        {/* AI orb */}
        <Animated.View entering={FadeInUp.delay(320).duration(540)} style={styles.orbContainer}>
          {/* Rings */}
          <PulseRing size={200} delay={0}   color={colors.accent.primary} />
          <PulseRing size={154} delay={500} color={colors.accent.primary} thickness={1.5} />
          <PulseRing size={108} delay={1000} color={colors.accent.primary} thickness={2} />

          {/* Spinning arcs */}
          <SpinArc size={176} duration={5000} />
          <SpinArc size={132} duration={3500} reverse />

          {/* Scan line */}
          <View style={styles.scanContainer}><ScanLine /></View>

          {/* Core pulse dot */}
          <Animated.View style={[styles.orbCore, coreStyle]}>
            <LinearGradient
              colors={[colors.accent.gradient1, colors.accent.gradient2]}
              style={StyleSheet.absoluteFill}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            />
          </Animated.View>
        </Animated.View>

        {/* Step text */}
        <Animated.View entering={FadeInUp.delay(460).duration(480)} style={styles.stepBlock}>
          <Text style={styles.title}>Creating your look</Text>
          <Animated.Text key={currentStep} entering={FadeIn.duration(320)} style={styles.stepText}>
            {currentStep}
          </Animated.Text>
        </Animated.View>
      </View>

      {/* Bottom progress */}
      <Animated.View
        entering={FadeInUp.delay(600).duration(480)}
        style={[styles.bottom, { paddingBottom: insets.bottom + 28 }]}
      >
        <View style={styles.progressHeader}>
          <Text style={styles.progressLabel}>Generating your look</Text>
          <Text style={styles.progressPct}>{percentText}</Text>
        </View>
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, progressStyle]}>
            <LinearGradient
              colors={[colors.accent.gradient1, colors.accent.gradient2]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
            {/* Shimmer on fill */}
            <View style={styles.progressShimmer} />
          </Animated.View>
        </View>
        <Text style={styles.hint}>Usually 20–60 seconds · Please wait</Text>

        {/* Outfit analysis card — appears once analysis is ready */}
        {outfitAnalysis && (
          <Animated.View entering={FadeInUp.duration(400)} style={styles.analysisCard}>
            <View style={styles.analysisHeader}>
              <View style={styles.analysisDot} />
              <Text style={styles.analysisTitle}>Outfit Detected</Text>
            </View>
            <Text style={styles.analysisType}>{outfitAnalysis.garment_type}</Text>
            <View style={styles.analysisRow}>
              {outfitAnalysis.colors.slice(0, 3).map((c, i) => (
                <View key={i} style={styles.analysisPill}>
                  <Text style={styles.analysisPillText}>{c}</Text>
                </View>
              ))}
              {outfitAnalysis.occasion ? (
                <View style={[styles.analysisPill, styles.analysisPillAccent]}>
                  <Text style={[styles.analysisPillText, { color: colors.accent.primary }]}>
                    {outfitAnalysis.occasion}
                  </Text>
                </View>
              ) : null}
            </View>
            {outfitAnalysis.enhancement_tip ? (
              <Text style={styles.analysisTip}>💡 {outfitAnalysis.enhancement_tip}</Text>
            ) : null}
          </Animated.View>
        )}
      </Animated.View>
    </View>
  );
}

function PhotoThumb({ uri, label }: { uri: string | null; label: string }) {
  return (
    <View style={styles.thumbCard}>
      {uri ? (
        <Image source={{ uri }} style={styles.thumbImg} />
      ) : (
        <View style={[styles.thumbImg, styles.thumbPlaceholder]} />
      )}
      <Text style={styles.thumbLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bgGlow: {
    position: 'absolute',
    width: SW,
    height: SW,
    top: 0,
    alignSelf: 'center',
    borderRadius: SW / 2,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  headerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: colors.accent.muted,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: colors.accent.primary + '20',
  },
  headerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent.primary,
  },
  headerLabel: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 10.5,
    letterSpacing: 2,
    color: colors.accent.primary,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 28,
    paddingHorizontal: 24,
  },
  thumbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumbCard: {
    alignItems: 'center',
    gap: 7,
  },
  thumbImg: {
    width: 78,
    height: 100,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.accent.primary + '30',
    backgroundColor: colors.bg.secondary,
  },
  thumbPlaceholder: {
    backgroundColor: colors.bg.secondary,
  },
  thumbLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 11,
    color: colors.text.tertiary,
    letterSpacing: 0.3,
  },
  bridgeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 20,
    position: 'relative',
  },
  bridgeLine: {
    width: 14,
    height: 1,
    backgroundColor: colors.accent.primary,
    opacity: 0.3,
  },
  orbContainer: {
    width: 220,
    height: 220,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanContainer: {
    position: 'absolute',
    width: 90,
    height: 120,
    overflow: 'hidden',
  },
  scanLine: {
    height: 2,
    width: '100%',
  },
  orbCore: {
    width: 52,
    height: 52,
    borderRadius: 26,
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 24,
    elevation: 16,
  },
  stepBlock: {
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    fontSize: 26,
    color: colors.text.primary,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  stepText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
  bottom: {
    width: '100%',
    paddingHorizontal: 24,
    gap: 10,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 13,
    color: colors.text.secondary,
  },
  progressPct: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 13,
    color: colors.accent.primary,
  },
  progressTrack: {
    width: '100%',
    height: 5,
    backgroundColor: colors.card.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    overflow: 'hidden',
    position: 'relative',
  },
  progressShimmer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: 20,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  hint: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 11,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
  analysisCard: {
    backgroundColor: colors.bg.secondary,
    borderRadius: 16,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.accent.primary + '20',
    marginTop: 4,
  },
  analysisHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  analysisDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent.primary,
  },
  analysisTitle: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 10,
    color: colors.accent.primary,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  analysisType: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    fontSize: 18,
    color: colors.text.primary,
  },
  analysisRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  analysisPill: {
    backgroundColor: colors.bg.tertiary,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  analysisPillAccent: {
    backgroundColor: colors.accent.muted,
    borderColor: colors.accent.primary + '25',
  },
  analysisPillText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 11,
    color: colors.text.secondary,
  },
  analysisTip: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 11,
    color: colors.text.tertiary,
    lineHeight: 16,
    fontStyle: 'italic',
  },
});
