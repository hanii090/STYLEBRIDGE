// app/tryon/processing.tsx — Clean AI processing screen
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, Image } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  withDelay,
  Easing,
  FadeInUp,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useStore, type SavedLook } from '../../store/useStore';
import { generateTryOnFromImage } from '../../services/api';
import { usePurchases } from '../../hooks/usePurchases';
import { saveLookToDisk, getLookUri } from '../../services/lookStorage';
import { colors } from '../../theme/colors';
import { track } from '../../services/analytics';
import { useToast } from '../../components/ToastProvider';

const { width: SW } = Dimensions.get('window');

const STEPS = [
  'Analysing your photos',
  'Detecting outfit details',
  'Mapping body shape',
  'Fitting clothes to you',
  'Adjusting lighting',
  'Refining details',
  'Finalising your look',
];

// ── Pulsing ring ─────────────────────────────────────────────────────────────
function PulseRing({ size, delay, color }: { size: number; delay: number; color: string }) {
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = withDelay(delay, withRepeat(
      withSequence(
        withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
      ), -1, false,
    ));
  }, []);
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 1], [0.1, 0.3]),
    transform: [{ scale: interpolate(pulse.value, [0, 1], [0.95, 1.06]) }],
  }));
  return (
    <Animated.View style={[{
      position: 'absolute', width: size, height: size, borderRadius: size / 2,
      borderWidth: 1, borderColor: color,
    }, style]} />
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

  // Progress bar
  const progressWidth = useSharedValue(0);
  const progressStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value}%` as any,
  }));

  // Dot spinner
  const dotRotation = useSharedValue(0);
  useEffect(() => {
    dotRotation.value = withRepeat(
      withTiming(360, { duration: 3000, easing: Easing.linear }), -1, false,
    );
  }, []);
  const dotStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${dotRotation.value}deg` }],
  }));

  useEffect(() => {
    progressWidth.value = withTiming(90, { duration: 60000, easing: Easing.bezierFn(0.1, 0.4, 0.2, 1) });

    const stepInterval = setInterval(() => {
      stepIndex.current = (stepIndex.current + 1) % STEPS.length;
      setCurrentStep(STEPS[stepIndex.current]);
    }, 3500);

    let pctVal = 0;
    const pctInterval = setInterval(() => {
      if (pctVal >= 90) { setPercentText('90%'); return; }
      // Ease out — fast at start, slow near 90
      const increment = Math.max(1, Math.floor((90 - pctVal) / 30));
      pctVal = Math.min(pctVal + increment, 90);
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
      toast.error('The AI couldn\'t generate your look in time. Try again with clearer photos.', 'Taking too long');
      setPendingTryOn(null);
      router.replace('/');
    }, TIMEOUT_MS);

    track('tryon_started');

    generateTryOnFromImage({
      user_photo_base64: pendingTryOn.userPhoto,
      outfit_image_base64: pendingTryOn.outfitPhoto,
    }, controller.signal)
      .then(async (res) => {
        if (timedOut || cancelled) return;
        clearTimeout(timer);
        const hasImage = !!(res.generated_image_base64 && res.generated_image_base64.length > 100);
        if (hasImage) {
          await recordUsage();
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          progressWidth.value = withTiming(100, { duration: 300 });
          setPercentText('100%');
          setTryOnResult(res.generated_image_base64);
          setTryOnAssessment(res.match_assessment ?? null);

          // Auto-save
          try {
            const id = Date.now().toString();
            const meta = await saveLookToDisk(id, res.generated_image_base64);
            const look: SavedLook = {
              id: meta.id,
              imageBase64: '',
              createdAt: meta.createdAt,
              fileUri: getLookUri(meta.id),
            };
            addSavedLook(look);
            console.log('[AutoSave] Look saved:', meta.id);
          } catch (saveErr) {
            console.warn('[AutoSave] Failed:', saveErr);
          }

          track('tryon_completed', { auto_saved: 'true' });
          setPendingTryOn(null);
          setTimeout(() => router.replace('/tryon/result'), 400);
        } else {
          console.warn('Try-on returned no image:', res.error || res.match_assessment);
          setTryOnResult(null);
          setTryOnAssessment(res.match_assessment ?? null);
          setPendingTryOn(null);
          router.replace('/tryon/result');
        }
      })
      .catch((err) => {
        if (timedOut || cancelled) return;
        clearTimeout(timer);
        console.warn('Try-on generation failed:', err?.message || err);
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
      <LinearGradient
        colors={['#FDFBF9', '#F8F3EE', '#F3EDE6']}
        style={StyleSheet.absoluteFill}
      />

      {/* Header */}
      <Animated.View entering={FadeInUp.delay(100).duration(400)} style={styles.header}>
        <Text style={styles.headerLabel}>AI VIRTUAL TRY-ON</Text>
      </Animated.View>

      {/* Center visual */}
      <View style={styles.center}>
        {/* Thumbnails side by side */}
        <Animated.View entering={FadeInUp.delay(200).duration(500)} style={styles.thumbRow}>
          {outfitThumb ? (
            <View style={styles.thumbCard}>
              <Image source={{ uri: outfitThumb }} style={styles.thumbImg} />
              <Text style={styles.thumbLabel}>Outfit</Text>
            </View>
          ) : <View style={[styles.thumbCard, styles.thumbPlaceholder]}><Text style={styles.thumbLabel}>Outfit</Text></View>}

          <View style={styles.arrowWrap}>
            <View style={styles.arrowLine} />
            <Animated.View style={[styles.dotSpinner, dotStyle]}>
              <View style={styles.dotInner} />
            </Animated.View>
            <View style={styles.arrowLine} />
          </View>

          {userThumb ? (
            <View style={styles.thumbCard}>
              <Image source={{ uri: userThumb }} style={styles.thumbImg} />
              <Text style={styles.thumbLabel}>You</Text>
            </View>
          ) : <View style={[styles.thumbCard, styles.thumbPlaceholder]}><Text style={styles.thumbLabel}>You</Text></View>}
        </Animated.View>

        {/* Pulse animation area */}
        <Animated.View entering={FadeInUp.delay(400).duration(600)} style={styles.pulseArea}>
          <PulseRing size={140} delay={0} color={colors.accent.primary} />
          <PulseRing size={100} delay={400} color={colors.accent.primary} />
          <PulseRing size={180} delay={800} color={colors.accent.primary + '80'} />

          <LinearGradient
            colors={[colors.accent.gradient1, colors.accent.gradient2]}
            style={styles.centerDot}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          />
        </Animated.View>

        {/* Step text */}
        <Animated.View entering={FadeInUp.delay(500).duration(500)} style={styles.stepBlock}>
          <Text style={styles.title}>Creating your look</Text>
          <Animated.Text key={currentStep} entering={FadeInUp.duration(300)} style={styles.stepText}>
            {currentStep}
          </Animated.Text>
        </Animated.View>
      </View>

      {/* Bottom progress */}
      <Animated.View entering={FadeInUp.delay(600).duration(500)} style={[styles.bottom, { paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.progressHeader}>
          <Text style={styles.progressLabel}>Generating</Text>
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
          </Animated.View>
        </View>
        <Text style={styles.hint}>Usually takes 15–60 seconds</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  headerLabel: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 11,
    letterSpacing: 2.5,
    color: colors.accent.primary,
    opacity: 0.7,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 32,
    paddingHorizontal: 24,
  },
  thumbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  thumbCard: {
    alignItems: 'center',
    gap: 8,
  },
  thumbImg: {
    width: 80,
    height: 100,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.card.border,
    backgroundColor: colors.bg.secondary,
  },
  thumbPlaceholder: {
    width: 80,
    height: 100,
    borderRadius: 16,
    backgroundColor: colors.bg.secondary,
    borderWidth: 1,
    borderColor: colors.card.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 11,
    color: colors.text.tertiary,
    letterSpacing: 0.3,
  },
  arrowWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingBottom: 24,
  },
  arrowLine: {
    width: 12,
    height: 1,
    backgroundColor: colors.accent.primary,
    opacity: 0.3,
  },
  dotSpinner: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'transparent',
    borderTopColor: colors.accent.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dotInner: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.accent.primary,
  },
  pulseArea: {
    width: 200,
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerDot: {
    width: 48,
    height: 48,
    borderRadius: 24,
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 12,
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
    fontSize: 14,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
  bottom: {
    width: '100%',
    paddingHorizontal: 24,
    gap: 8,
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
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 13,
    color: colors.accent.primary,
  },
  progressTrack: {
    width: '100%',
    height: 4,
    backgroundColor: colors.card.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
    overflow: 'hidden',
  },
  hint: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 11,
    color: colors.text.tertiary,
    textAlign: 'center',
    marginTop: 2,
  },
});
