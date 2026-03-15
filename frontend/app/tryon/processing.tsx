// app/tryon/processing.tsx — Fullscreen AI try-on loading screen with multi-ring pulse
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
  FadeOutDown,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Sparkle } from '../../icons';
import { useStore } from '../../store/useStore';
import { generateTryOnFromImage } from '../../services/api';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';

const STEPS = [
  'Analysing your screenshot…',
  'Detecting outfit pieces…',
  'Fitting clothes to your body…',
  'Adding final details…',
];

export default function ProcessingScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { pendingTryOn, setPendingTryOn, setTryOnResult, setTryOnAssessment } = useStore();

  const stepIndex = useRef(0);
  const [stepText, setStepText] = React.useState(STEPS[0]);

  // Pulse animation for the ring
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0.6);
  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1.18, { duration: 900, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
    opacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 900 }),
        withTiming(0.5, { duration: 900 })
      ),
      -1,
      false
    );

    // Cycle step text
    const interval = setInterval(() => {
      stepIndex.current = (stepIndex.current + 1) % STEPS.length;
      setStepText(STEPS[stepIndex.current]);
    }, 2200);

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
        'The AI is still processing. This can happen with complex outfits. Please try again with clearer photos.',
        [
          { text: 'Try Again', onPress: () => router.replace('/') },
          { text: 'Wait', style: 'cancel' },
        ]
      );
    }, TIMEOUT_MS);

    generateTryOnFromImage({
      user_photo_base64: pendingTryOn.userPhoto,
      outfit_image_base64: pendingTryOn.outfitPhoto,
    })
      .then((res) => {
        if (timedOut || cancelled) return;
        clearTimeout(timer);
        setTryOnResult(res.generated_image_base64 ?? null);
        setTryOnAssessment(res.match_assessment ?? null);
        setPendingTryOn(null);
        router.replace('/tryon/result');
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
      <Animated.View entering={FadeIn.duration(300)} style={styles.center}>
        {/* Pulsing ring */}
        <View style={styles.ringWrapper}>
          <Animated.View style={[styles.ring, ringStyle]} />
          <View style={styles.innerCircle}>
            <Sparkle size={36} color={colors.accent.primary} weight="fill" />
          </View>
        </View>

        <Text style={styles.title}>Creating your look</Text>
        <Animated.Text key={stepText} entering={FadeIn.duration(400)} style={styles.stepText}>
          {stepText}
        </Animated.Text>
      </Animated.View>

      <Text style={[styles.hint, { paddingBottom: insets.bottom + 20 }]}>
        This usually takes 15–45 seconds
      </Text>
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
    gap: 20,
    paddingHorizontal: 40,
  },
  ringWrapper: {
    width: 120,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ring: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: colors.accent.primary,
    opacity: 0.6,
  },
  innerCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.accent.muted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sparkle: {
    fontSize: 36,
  },
  title: {
    ...typography.headlineLarge,
    color: colors.text.primary,
    textAlign: 'center',
  },
  stepText: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  hint: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
});
