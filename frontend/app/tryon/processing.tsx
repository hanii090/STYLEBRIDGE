// app/tryon/processing.tsx — Fullscreen AI try-on loading (modernized multi-ring)
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  withDelay,
  Easing,
  FadeIn,
  FadeInUp,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Sparkle } from '../../icons';
import { useStore } from '../../store/useStore';
import { generateTryOnFromImage } from '../../services/api';
import { usePurchases } from '../../hooks/usePurchases';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';

const STEPS = [
  'Analysing your screenshot…',
  'Detecting outfit pieces…',
  'Mapping your body shape…',
  'Fitting clothes to you…',
  'Refining the details…',
  'Almost there…',
];

function PulsingRing({ size, delay, color }: { size: number; delay: number; color: string }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, { duration: 2400, easing: Easing.out(Easing.cubic) }),
        -1,
        false,
      ),
    );
  }, []);
  const style = useAnimatedStyle(() => {
    const scale = interpolate(progress.value, [0, 1], [0.6, 1.3]);
    const opacity = interpolate(progress.value, [0, 0.4, 1], [0.6, 0.3, 0]);
    return { transform: [{ scale }], opacity };
  });
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 2,
          borderColor: color,
        },
        style,
      ]}
    />
  );
}

function FloatingDot({ angle, distance, delay }: { angle: number; distance: number; delay: number }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      ),
    );
  }, []);
  const rad = (angle * Math.PI) / 180;
  const x = Math.cos(rad) * distance;
  const y = Math.sin(rad) * distance;
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.5, 1], [0.2, 0.7, 0.2]),
    transform: [
      { translateX: x + interpolate(progress.value, [0, 1], [0, 6]) },
      { translateY: y + interpolate(progress.value, [0, 1], [0, -6]) },
      { scale: interpolate(progress.value, [0, 0.5, 1], [0.8, 1.2, 0.8]) },
    ],
  }));
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          width: 6,
          height: 6,
          borderRadius: 3,
          backgroundColor: colors.accent.primary,
        },
        style,
      ]}
    />
  );
}

export default function ProcessingScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { pendingTryOn, setPendingTryOn, setTryOnResult, setTryOnAssessment } = useStore();
  const { recordUsage } = usePurchases();

  const stepIndex = useRef(0);
  const [stepText, setStepText] = React.useState(STEPS[0]);

  // Progress bar
  const progressWidth = useSharedValue(0);
  const progressStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value}%` as any,
  }));

  useEffect(() => {
    // Animate progress bar slowly from 0 to ~90% over 60s
    progressWidth.value = withTiming(90, { duration: 60000, easing: Easing.linear });

    // Cycle step text
    const interval = setInterval(() => {
      stepIndex.current = (stepIndex.current + 1) % STEPS.length;
      setStepText(STEPS[stepIndex.current]);
    }, 2800);

    return () => clearInterval(interval);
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
      Alert.alert(
        'Taking too long',
        'The AI wasn\'t able to generate your look in time. This can happen with complex outfits or unclear photos.',
        [
          {
            text: 'Try Again',
            onPress: () => {
              setPendingTryOn(null);
              router.replace('/');
            },
          },
        ]
      );
    }, TIMEOUT_MS);

    generateTryOnFromImage({
      user_photo_base64: pendingTryOn.userPhoto,
      outfit_image_base64: pendingTryOn.outfitPhoto,
    }, controller.signal)
      .then(async (res) => {
        if (timedOut || cancelled) return;
        clearTimeout(timer);
        const hasImage = !!(res.generated_image_base64 && res.generated_image_base64.length > 100);
        if (hasImage) {
          // Only record usage on successful generation
          await recordUsage();
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          progressWidth.value = withTiming(100, { duration: 300 });
          setTryOnResult(res.generated_image_base64);
          setTryOnAssessment(res.match_assessment ?? null);
          setPendingTryOn(null);
          setTimeout(() => router.replace('/tryon/result'), 350);
        } else {
          // Generation returned but no image — don't consume credit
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
        setTryOnResult(null);
        setTryOnAssessment(null);
        setPendingTryOn(null);
        router.replace('/tryon/result');
      });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <LinearGradient
        colors={[colors.bg.primary, '#F3EDE4', colors.bg.secondary]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />

      <Animated.View entering={FadeIn.duration(400)} style={styles.center}>
        {/* Multi-ring pulse */}
        <View style={styles.ringWrapper}>
          <PulsingRing size={160} delay={0} color={colors.accent.primary + '40'} />
          <PulsingRing size={140} delay={400} color={colors.accent.primary + '50'} />
          <PulsingRing size={120} delay={800} color={colors.accent.primary + '60'} />

          {/* Floating dots */}
          <FloatingDot angle={0} distance={55} delay={0} />
          <FloatingDot angle={72} distance={55} delay={300} />
          <FloatingDot angle={144} distance={55} delay={600} />
          <FloatingDot angle={216} distance={55} delay={900} />
          <FloatingDot angle={288} distance={55} delay={1200} />

          {/* Inner circle */}
          <LinearGradient
            colors={[colors.accent.gradient1, colors.accent.gradient2]}
            style={styles.innerCircle}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Sparkle size={32} color={colors.text.inverse} weight="fill" />
          </LinearGradient>
        </View>

        <Animated.View entering={FadeInUp.delay(200).duration(400)} style={styles.textContainer}>
          <Text style={styles.title}>Creating your look</Text>
          <Animated.Text key={stepText} entering={FadeIn.duration(500)} style={styles.stepText}>
            {stepText}
          </Animated.Text>
        </Animated.View>
      </Animated.View>

      {/* Progress bar */}
      <View style={[styles.bottomSection, { paddingBottom: insets.bottom + 24 }]}>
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
        <Text style={styles.hint}>
          This usually takes 15–45 seconds
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 32,
    paddingHorizontal: 40,
  },
  ringWrapper: {
    width: 180,
    height: 180,
    justifyContent: 'center',
    alignItems: 'center',
  },
  innerCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  textContainer: {
    alignItems: 'center',
    gap: 8,
  },
  title: {
    ...typography.displaySmall,
    color: colors.text.primary,
    textAlign: 'center',
  },
  stepText: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    textAlign: 'center',
    minHeight: 20,
  },
  bottomSection: {
    width: '100%',
    paddingHorizontal: 40,
    gap: 12,
    alignItems: 'center',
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
    ...typography.caption,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
});
