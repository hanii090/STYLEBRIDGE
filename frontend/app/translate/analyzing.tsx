// app/translate/analyzing.tsx - AI processing overlay
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  FadeIn,
  FadeInLeft,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  withSpring,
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
import { radius } from '../../theme/spacing';
import { useStore } from '../../store/useStore';
import { analyzeOutfit } from '../../services/api';
import { demoTranslations } from '../../constants/demo-data';

const analysisSteps = [
  { id: 1, text: 'Scanning garments...', Icon: Sparkle },
  { id: 2, text: 'Extracting colour palette...', Icon: Palette },
  { id: 3, text: 'Identifying silhouette & fabric...', Icon: TShirt },
  { id: 4, text: 'Mapping cultural equivalents...', Icon: Translate },
  { id: 5, text: 'Finding shoppable matches...', Icon: ShoppingBag },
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
          <Check size={20} color={colors.semantic.success} weight="bold" />
        ) : (
          <step.Icon size={20} color={iconColor} weight={isActive ? 'fill' : 'regular'} />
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
  
  const orb1X = useSharedValue(0);
  const orb2X = useSharedValue(0);
  const orb3X = useSharedValue(0);

  useEffect(() => {
    // Animate orbs
    orb1X.value = withRepeat(
      withSequence(
        withTiming(30, { duration: 3000 }),
        withTiming(-30, { duration: 3000 })
      ),
      -1,
      true
    );
    orb2X.value = withRepeat(
      withSequence(
        withTiming(-20, { duration: 2500 }),
        withTiming(20, { duration: 2500 })
      ),
      -1,
      true
    );
    orb3X.value = withRepeat(
      withSequence(
        withTiming(15, { duration: 2000 }),
        withTiming(-15, { duration: 2000 })
      ),
      -1,
      true
    );
  }, []);

  const orb1Style = useAnimatedStyle(() => ({
    transform: [{ translateX: orb1X.value }, { translateY: orb1X.value * 0.5 }],
  }));
  const orb2Style = useAnimatedStyle(() => ({
    transform: [{ translateX: orb2X.value }, { translateY: orb2X.value * -0.3 }],
  }));
  const orb3Style = useAnimatedStyle(() => ({
    transform: [{ translateX: orb3X.value }, { translateY: orb3X.value * 0.7 }],
  }));

  useEffect(() => {
    // Simulate step progression
    const stepInterval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev < analysisSteps.length - 1) {
          return prev + 1;
        }
        return prev;
      });
    }, 1500);

    // Progress bar
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev < 100) return prev + 2;
        return prev;
      });
    }, 100);

    // Call API and navigate when done
    const analyzeAndNavigate = async () => {
      try {
        if (imageBase64) {
          const response = await analyzeOutfit({
            image_base64: imageBase64,
            direction: selectedDirection,
          });
          
          if (response.success && response.translation) {
            setCurrentTranslation(response.translation);
            addRecentTranslation(response.translation);
            
            setTimeout(() => {
              router.replace(`/translate/${response.translation.id}`);
            }, 500);
            return;
          }
        }
        
        // Fallback to demo data
        setTimeout(() => {
          const demoTranslation = demoTranslations[0];
          setCurrentTranslation(demoTranslation as any);
          router.replace(`/translate/${demoTranslation.id}`);
        }, 500);
      } catch (error) {
        console.error('Analysis error:', error);
        // Navigate to demo on error
        setTimeout(() => {
          const demoTranslation = demoTranslations[0];
          router.replace(`/translate/${demoTranslation.id}`);
        }, 500);
      }
    };

    // Start analysis after showing steps
    const timeout = setTimeout(analyzeAndNavigate, 6000);

    return () => {
      clearInterval(stepInterval);
      clearInterval(progressInterval);
      clearTimeout(timeout);
    };
  }, [imageBase64, selectedDirection]);

  return (
    <View style={styles.container}>
      {/* Background gradient orbs */}
      <Animated.View style={[styles.orb, styles.orb1, orb1Style]}>
        <LinearGradient
          colors={[colors.accent.primary, 'transparent']}
          style={StyleSheet.absoluteFillObject}
        />
      </Animated.View>
      <Animated.View style={[styles.orb, styles.orb2, orb2Style]}>
        <LinearGradient
          colors={[colors.metallic.gold, 'transparent']}
          style={StyleSheet.absoluteFillObject}
        />
      </Animated.View>
      <Animated.View style={[styles.orb, styles.orb3, orb3Style]}>
        <LinearGradient
          colors={[colors.semantic.success, 'transparent']}
          style={StyleSheet.absoluteFillObject}
        />
      </Animated.View>

      {/* Content */}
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
          <View style={styles.imageGlow} />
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

        {/* Status text */}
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
  orb: {
    position: 'absolute',
    borderRadius: 150,
    opacity: 0.2,
  },
  orb1: {
    width: 300,
    height: 300,
    top: '10%',
    right: -50,
  },
  orb2: {
    width: 250,
    height: 250,
    bottom: '20%',
    left: -80,
  },
  orb3: {
    width: 200,
    height: 200,
    top: '40%',
    left: '30%',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  imageContainer: {
    marginBottom: 32,
    position: 'relative',
  },
  image: {
    width: 120,
    height: 160,
    borderRadius: radius.xl,
  },
  imagePlaceholder: {
    backgroundColor: colors.bg.tertiary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageGlow: {
    position: 'absolute',
    top: -10,
    left: -10,
    right: -10,
    bottom: -10,
    borderRadius: radius.xl + 10,
    backgroundColor: colors.accent.primary,
    opacity: 0.15,
    zIndex: -1,
  },
  progressContainer: {
    width: '100%',
    height: 4,
    backgroundColor: colors.bg.tertiary,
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
    gap: 16,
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
    backgroundColor: colors.glass.bg,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.glass.border,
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
