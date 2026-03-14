// app/translate/analyzing.tsx - Professional AI processing screen
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  Pressable,
  Dimensions,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeInLeft,
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  withSpring,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Sparkle,
  Palette,
  TShirt,
  Translate,
  ShoppingBag,
  Check,
  CloseIcon,
} from '../../icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { useStore } from '../../store/useStore';
import { analyzeOutfit } from '../../services/api';
import { springs } from '../../animations/springs';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

const STEPS = [
  { id: 1, text: 'Scanning garments', Icon: TShirt },
  { id: 2, text: 'Extracting colour palette', Icon: Palette },
  { id: 3, text: 'Mapping cultural equivalents', Icon: Translate },
  { id: 4, text: 'Finding brand matches', Icon: ShoppingBag },
  { id: 5, text: 'Finalising your look', Icon: Sparkle },
];

function StepRow({
  step,
  status,
  index,
}: {
  step: typeof STEPS[0];
  status: 'pending' | 'active' | 'done';
  index: number;
}) {
  const spin = useSharedValue(0);

  useEffect(() => {
    if (status === 'active') {
      spin.value = withRepeat(
        withTiming(360, { duration: 1200, easing: Easing.linear }),
        -1, false
      );
    } else {
      spin.value = 0;
    }
  }, [status]);

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }],
  }));

  const iconColor =
    status === 'done' ? colors.semantic.success
    : status === 'active' ? colors.accent.primary
    : 'rgba(255,255,255,0.3)';

  const textOpacity = status === 'pending' ? 0.4 : 1;

  return (
    <Animated.View
      entering={FadeInLeft.delay(index * 120).duration(320).easing(Easing.out(Easing.cubic))}
      style={styles.stepRow}
    >
      <Animated.View style={[
        styles.stepDot,
        status === 'active' && styles.stepDotActive,
        status === 'done' && styles.stepDotDone,
        spinStyle,
      ]}>
        {status === 'done'
          ? <Check size={14} color={colors.semantic.success} weight="bold" />
          : <step.Icon size={14} color={iconColor} weight={status === 'active' ? 'fill' : 'regular'} />
        }
      </Animated.View>
      <Text style={[styles.stepText, { opacity: textOpacity }]}>
        {step.text}
        {status === 'active' && '...'}
      </Text>
    </Animated.View>
  );
}

export default function AnalyzingScreen() {
  const router = useRouter();
  const { imageBase64 } = useLocalSearchParams<{ imageBase64: string }>();
  const { selectedDirection, addRecentTranslation, setCurrentTranslation } = useStore();
  const [currentStep, setCurrentStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isDone, setIsDone] = useState(false);
  const [showNudge, setShowNudge] = useState(false);
  const analysisStarted = useRef(false);
  const nudgeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const progressAnim = useSharedValue(0);
  const pulseAnim = useSharedValue(1);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progressAnim.value}%` as any,
  }));

  useEffect(() => {
    pulseAnim.value = withRepeat(
      withTiming(1.04, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
      -1, true
    );
  }, []);

  const imageScale = useAnimatedStyle(() => ({
    transform: [{ scale: pulseAnim.value }],
  }));

  useEffect(() => {
    if (analysisStarted.current) return;
    analysisStarted.current = true;

    const stepTimer = setInterval(() => {
      setCurrentStep((p) => Math.min(p + 1, STEPS.length - 1));
    }, 2200);

    nudgeTimer.current = setTimeout(() => setShowNudge(true), 15000);

    const analyzeAndNavigate = async () => {
      try {
        if (!imageBase64) throw new Error('No image provided');

        progressAnim.value = withTiming(85, { duration: 25000, easing: Easing.out(Easing.cubic) });

        const response = await analyzeOutfit({
          image_base64: imageBase64,
          direction: selectedDirection,
        });

        clearInterval(stepTimer);
        if (nudgeTimer.current) clearTimeout(nudgeTimer.current);
        setShowNudge(false);
        setCurrentStep(STEPS.length);
        progressAnim.value = withTiming(100, { duration: 400 });
        setIsDone(true);

        if (response.success && response.translation) {
          const translationWithMatches = {
            ...response.translation,
            product_matches: response.product_matches || [],
          };
          setCurrentTranslation(translationWithMatches as any);
          addRecentTranslation(translationWithMatches as any);

          setTimeout(() => {
            router.replace(`/translate/${response.translation.id}`);
          }, 600);
        } else {
          throw new Error('Analysis returned no translation');
        }
      } catch (err: any) {
        clearInterval(stepTimer);
        if (nudgeTimer.current) clearTimeout(nudgeTimer.current);
        progressAnim.value = withTiming(0, { duration: 300 });
        setError(err?.message?.includes('Network') ? 'Network error — check your connection and try again.' : 'Analysis failed. Please try again with a clearer photo.');
      }
    };

    analyzeAndNavigate();

    return () => {
      clearInterval(stepTimer);
      if (nudgeTimer.current) clearTimeout(nudgeTimer.current);
    };
  }, [imageBase64, selectedDirection]);

  return (
    <View style={styles.container}>
      {/* Full-bleed source image */}
      {imageBase64 && (
        <Animated.View style={[StyleSheet.absoluteFill, imageScale]}>
          <Image
            source={{ uri: `data:image/jpeg;base64,${imageBase64}` }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        </Animated.View>
      )}

      {/* Gradient overlay */}
      <LinearGradient
        colors={['rgba(74,73,71,0.15)', 'rgba(74,73,71,0.82)', 'rgba(74,73,71,0.97)']}
        locations={[0, 0.4, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Close button */}
      <Animated.View
        entering={FadeIn.delay(200)}
        style={styles.closeBtn}
      >
        <Pressable
          onPress={() => router.back()}
          style={styles.closePressable}
        >
          <CloseIcon size={18} color="#FFF" />
        </Pressable>
      </Animated.View>

      {/* Bottom panel */}
      <Animated.View entering={FadeInDown.delay(300).duration(320).easing(Easing.out(Easing.cubic))} style={styles.panel}>
        <BlurView intensity={40} tint="dark" style={styles.panelBlur}>
          {error ? (
            /* Error state */
            <Animated.View entering={FadeIn.duration(320).easing(Easing.out(Easing.cubic))} style={styles.errorContainer}>
              <Text style={styles.errorTitle}>Analysis Failed</Text>
              <Text style={styles.errorMessage}>{error}</Text>
              <Pressable
                style={styles.retryBtn}
                onPress={() => {
                  setError(null);
                  setCurrentStep(0);
                  analysisStarted.current = false;
                }}
              >
                <Text style={styles.retryBtnText}>Try Again</Text>
              </Pressable>
            </Animated.View>
          ) : (
            <>
              <Text style={styles.panelTitle}>
                {isDone ? 'Translation Complete' : 'Analysing your outfit'}
              </Text>

              {/* Progress bar */}
              <View style={styles.progressTrack}>
                <Animated.View style={[styles.progressFill, progressStyle]} />
              </View>

              {/* Steps */}
              <View style={styles.stepsList}>
                {STEPS.map((step, i) => (
                  <StepRow
                    key={step.id}
                    step={step}
                    index={i}
                    status={
                      currentStep > i ? 'done'
                      : currentStep === i ? 'active'
                      : 'pending'
                    }
                  />
                ))}
              </View>

              {showNudge && (
                <Animated.Text
                  entering={FadeIn.duration(500)}
                  style={styles.nudgeText}
                >
                  Still working — AI is crafting your look ✨
                </Animated.Text>
              )}

              <Text style={styles.hintText}>
                Powered by Gemini Vision AI
              </Text>
            </>
          )}
        </BlurView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.dark },
  closeBtn: {
    position: 'absolute',
    top: 56,
    right: 20,
    zIndex: 10,
  },
  closePressable: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  panel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
  },
  panelBlur: {
    padding: 28,
    paddingBottom: 44,
  },
  panelTitle: {
    ...typography.headlineLarge,
    color: '#FFF',
    marginBottom: 20,
  },
  progressTrack: {
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 2,
    marginBottom: 28,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent.secondary,
    borderRadius: 2,
  },
  stepsList: { gap: 14, marginBottom: 24 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  stepDotActive: {
    backgroundColor: colors.accent.muted,
    borderColor: colors.accent.primary,
  },
  stepDotDone: {
    backgroundColor: colors.semantic.success + '20',
    borderColor: colors.semantic.success + '60',
  },
  stepText: {
    ...typography.bodyMedium,
    color: '#FFF',
  },
  nudgeText: {
    ...typography.bodySmall,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    marginTop: 8,
    fontStyle: 'italic',
  },
  hintText: {
    ...typography.caption,
    color: 'rgba(255,255,255,0.4)',
    textAlign: 'center',
  },
  errorContainer: { alignItems: 'center', gap: 12 },
  errorTitle: { ...typography.headlineMedium, color: '#FFF' },
  errorMessage: {
    ...typography.bodyMedium,
    color: 'rgba(255,255,255,0.65)',
    textAlign: 'center',
    lineHeight: 22,
  },
  retryBtn: {
    marginTop: 8,
    backgroundColor: colors.accent.primary,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: radius.full ?? 99,
  },
  retryBtnText: {
    ...typography.labelLarge,
    color: '#FFF',
  },
});
