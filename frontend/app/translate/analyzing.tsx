// app/translate/analyzing.tsx - AI processing with warm design
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import Animated, {
  FadeIn,
  FadeInLeft,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Sparkle,
  Palette,
  TShirt,
  Translate,
  ShoppingBag,
  Check,
} from 'phosphor-react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius, spacing } from '../../theme/spacing';
import { useStore } from '../../store/useStore';
import { analyzeOutfit } from '../../services/api';
import { demoTranslations } from '../../constants/demo-data';

const analysisSteps = [
  { id: 1, text: 'Scanning garments...', Icon: Sparkle },
  { id: 2, text: 'Extracting colour palette...', Icon: Palette },
  { id: 3, text: 'Identifying silhouette...', Icon: TShirt },
  { id: 4, text: 'Mapping cultural equivalents...', Icon: Translate },
  { id: 5, text: 'Finding matches...', Icon: ShoppingBag },
];

function AnalysisStep({
  step,
  currentStep,
  index,
}: {
  step: typeof analysisSteps[0];
  currentStep: number;
  index: number;
}) {
  const isActive = currentStep === index;
  const isComplete = currentStep > index;
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (isActive) {
      rotation.value = withRepeat(
        withTiming(360, { duration: 1000, easing: Easing.linear }),
        -1,
        false
      );
    }
  }, [isActive]);

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: isActive ? `${rotation.value}deg` : '0deg' }],
  }));

  const iconColor = isComplete
    ? colors.semantic.success
    : isActive
    ? colors.accent.primary
    : colors.text.tertiary;

  return (
    <Animated.View
      entering={FadeInLeft.delay(index * 150).springify()}
      style={styles.stepContainer}
    >
      <Animated.View style={[styles.stepIcon, iconAnimatedStyle]}>
        {isComplete ? (
          <Check size={18} color={colors.semantic.success} weight="bold" />
        ) : (
          <step.Icon size={18} color={iconColor} weight={isActive ? 'fill' : 'regular'} />
        )}
      </Animated.View>
      <Text
        style={[
          styles.stepText,
          isActive && styles.stepTextActive,
          isComplete && styles.stepTextComplete,
        ]}
      >
        {step.text}
      </Text>
    </Animated.View>
  );
}

export default function AnalyzingScreen() {
  const router = useRouter();
  const { imageBase64 } = useLocalSearchParams<{ imageBase64: string }>();
  const { selectedDirection, addRecentTranslation, setCurrentTranslation } = useStore();
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const stepInterval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev < analysisSteps.length - 1) return prev + 1;
        return prev;
      });
    }, 1200);

    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev < 100) return prev + 2;
        return prev;
      });
    }, 80);

    const analyzeAndNavigate = async () => {
      try {
        if (imageBase64) {
          const response = await analyzeOutfit({
            image_base64: imageBase64,
            direction: selectedDirection,
          });

          if (response.success && response.translation) {
            // Attach product_matches to the translation object for the result screen
            const translationWithMatches = {
              ...response.translation,
              product_matches: response.product_matches || [],
            };
            setCurrentTranslation(translationWithMatches as any);
            addRecentTranslation(response.translation);

            setTimeout(() => {
              router.replace(`/translate/${response.translation.id}`);
            }, 500);
            return;
          }
        }

        setTimeout(() => {
          const demoTranslation = demoTranslations[0];
          setCurrentTranslation(demoTranslation as any);
          router.replace(`/translate/${demoTranslation.id}`);
        }, 500);
      } catch (error) {
        console.error('Analysis error:', error);
        setTimeout(() => {
          const demoTranslation = demoTranslations[0];
          setCurrentTranslation(demoTranslation as any);
          router.replace(`/translate/${demoTranslation.id}`);
        }, 500);
      }
    };

    const timeout = setTimeout(analyzeAndNavigate, 5000);

    return () => {
      clearInterval(stepInterval);
      clearInterval(progressInterval);
      clearTimeout(timeout);
    };
  }, [imageBase64, selectedDirection]);

  return (
    <View style={styles.container}>
      {/* Decorative circles */}
      <View style={[styles.circle, styles.circle1]} />
      <View style={[styles.circle, styles.circle2]} />

      <Animated.View entering={FadeIn.delay(100)} style={styles.content}>
        {/* Image thumbnail */}
        <View style={styles.imageContainer}>
          {imageBase64 ? (
            <Image
              source={{ uri: `data:image/jpeg;base64,${imageBase64}` }}
              style={styles.image}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.image, styles.imagePlaceholder]}>
              <TShirt size={40} color={colors.text.tertiary} weight="thin" />
            </View>
          )}
        </View>

        {/* Progress bar */}
        <View style={styles.progressContainer}>
          <View style={[styles.progressBar, { width: `${progress}%` }]} />
        </View>

        {/* Analysis steps */}
        <View style={styles.stepsContainer}>
          {analysisSteps.map((step, index) => (
            <AnalysisStep
              key={step.id}
              step={step}
              currentStep={currentStep}
              index={index}
            />
          ))}
        </View>

        <Animated.Text
          entering={FadeIn.delay(500)}
          style={styles.statusText}
        >
          Translating your look...
        </Animated.Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
    justifyContent: 'center',
    alignItems: 'center',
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
  content: {
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  imageContainer: {
    marginBottom: 32,
    shadowColor: colors.text.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  image: {
    width: 140,
    height: 180,
    borderRadius: radius.xl,
  },
  imagePlaceholder: {
    backgroundColor: colors.bg.tertiary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressContainer: {
    width: '100%',
    height: 4,
    backgroundColor: colors.neutral.sand,
    borderRadius: 2,
    marginBottom: 40,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: colors.accent.primary,
    borderRadius: 2,
  },
  stepsContainer: {
    alignSelf: 'stretch',
    gap: 14,
    marginBottom: 40,
  },
  stepContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.card.bg,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  stepText: {
    ...typography.bodyMedium,
    color: colors.text.tertiary,
  },
  stepTextActive: {
    ...typography.headlineSmall,
    color: colors.text.primary,
  },
  stepTextComplete: {
    color: colors.semantic.success,
  },
  statusText: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
  },
});
