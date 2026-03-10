// app/onboarding/index.tsx - Beautiful onboarding with outfit images
import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  ScrollView,
  Pressable,
  Image,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  interpolate,
  useAnimatedScrollHandler,
  Extrapolation,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight } from 'phosphor-react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, radius } from '../../theme/spacing';
import { Button, Chip } from '../../components/ui';
import { useStore } from '../../store/useStore';
import { onboardingSlides } from '../../constants/onboarding';
import { stylePreferences, sizes } from '../../constants/demo-data';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [showQuiz, setShowQuiz] = useState(false);
  const [selectedPreferences, setSelectedPreferences] = useState<string[]>([]);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const { setHasCompletedOnboarding, setUserProfile } = useStore();
  const scrollX = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });

  const handleScroll = (event: any) => {
    const slideIndex = Math.round(
      event.nativeEvent.contentOffset.x / SCREEN_WIDTH
    );
    setCurrentSlide(slideIndex);
  };

  const handleNext = () => {
    if (currentSlide < onboardingSlides.length - 1) {
      scrollRef.current?.scrollTo({
        x: (currentSlide + 1) * SCREEN_WIDTH,
        animated: true,
      });
    } else {
      setShowQuiz(true);
    }
  };

  const handleSkip = () => {
    setShowQuiz(true);
  };

  const handleComplete = () => {
    setUserProfile({
      name: 'Style Explorer',
      memberSince: new Date().toISOString(),
      stylePreferences: selectedPreferences,
      size: selectedSize,
      savedTranslations: [],
    });
    setHasCompletedOnboarding(true);
    router.replace('/(tabs)');
  };

  const togglePreference = (pref: string) => {
    setSelectedPreferences((prev) =>
      prev.includes(pref)
        ? prev.filter((p) => p !== pref)
        : [...prev, pref]
    );
  };

  if (showQuiz) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Animated.View 
          entering={FadeInUp.delay(100).springify()}
          style={styles.quizContainer}
        >
          <Text style={styles.quizTitle}>What brings you here?</Text>
          <Text style={styles.quizSubtitle}>Select all that apply</Text>
          
          <View style={styles.preferencesContainer}>
            {stylePreferences.map((pref, index) => (
              <Animated.View
                key={pref}
                entering={FadeInUp.delay(150 + index * 50).springify()}
              >
                <Chip
                  label={pref}
                  selected={selectedPreferences.includes(pref)}
                  onPress={() => togglePreference(pref)}
                  style={styles.preferenceChip}
                />
              </Animated.View>
            ))}
          </View>
          
          <Animated.View entering={FadeInUp.delay(500).springify()}>
            <Text style={styles.sizeLabel}>Your size (optional)</Text>
            <View style={styles.sizesContainer}>
              {sizes.map((size) => (
                <Chip
                  key={size}
                  label={size}
                  selected={selectedSize === size}
                  onPress={() => setSelectedSize(size)}
                  size="small"
                />
              ))}
            </View>
          </Animated.View>
        </Animated.View>
        
        <Animated.View 
          entering={FadeInUp.delay(600).springify()}
          style={[styles.bottomContainer, { paddingBottom: insets.bottom + 20 }]}
        >
          <Button
            title="Get Started"
            onPress={handleComplete}
            fullWidth
            icon={<ArrowRight size={18} color={colors.text.inverse} weight="bold" />}
          />
        </Animated.View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Skip button */}
      <Pressable 
        style={[styles.skipButton, { top: insets.top + 16 }]} 
        onPress={handleSkip}
      >
        <Text style={styles.skipText}>Skip</Text>
      </Pressable>
      
      {/* Slides */}
      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={scrollHandler}
        onMomentumScrollEnd={handleScroll}
        scrollEventThrottle={16}
        style={styles.slidesContainer}
      >
        {onboardingSlides.map((slide, index) => (
          <View key={slide.id} style={styles.slide}>
            {/* Large outfit image */}
            <View style={styles.imageContainer}>
              <Image
                source={{ uri: slide.image }}
                style={styles.slideImage}
                resizeMode="cover"
              />
              <View style={[styles.imageOverlay, { backgroundColor: slide.accent + '20' }]} />
            </View>
            
            {/* Content card at bottom */}
            <View style={[styles.contentCard, { paddingBottom: insets.bottom + 100 }]}>
              <View style={[styles.accentDot, { backgroundColor: slide.accent }]} />
              <Text style={styles.slideTitle}>{slide.title}</Text>
              <Text style={styles.slideSubtitle}>{slide.subtitle}</Text>
            </View>
          </View>
        ))}
      </Animated.ScrollView>
      
      {/* Bottom controls */}
      <View style={[styles.controlsContainer, { paddingBottom: insets.bottom + 20 }]}>
        {/* Dots indicator */}
        <View style={styles.dotsContainer}>
          {onboardingSlides.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                currentSlide === index && styles.dotActive,
              ]}
            />
          ))}
        </View>
        
        {/* Next button */}
        <Button
          title={currentSlide === onboardingSlides.length - 1 ? "Continue" : "Next"}
          onPress={handleNext}
          fullWidth
          icon={<ArrowRight size={18} color={colors.text.inverse} weight="bold" />}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  skipButton: {
    position: 'absolute',
    right: 20,
    zIndex: 10,
    padding: 8,
  },
  skipText: {
    ...typography.labelLarge,
    color: colors.text.secondary,
  },
  slidesContainer: {
    flex: 1,
  },
  slide: {
    width: SCREEN_WIDTH,
    flex: 1,
  },
  imageContainer: {
    height: SCREEN_HEIGHT * 0.55,
    overflow: 'hidden',
  },
  slideImage: {
    width: '100%',
    height: '100%',
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  contentCard: {
    flex: 1,
    backgroundColor: colors.bg.primary,
    marginTop: -40,
    borderTopLeftRadius: radius['3xl'],
    borderTopRightRadius: radius['3xl'],
    paddingHorizontal: 32,
    paddingTop: 32,
  },
  accentDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: 16,
  },
  slideTitle: {
    ...typography.displayMedium,
    color: colors.text.primary,
    marginBottom: 12,
  },
  slideSubtitle: {
    ...typography.bodyLarge,
    color: colors.text.secondary,
    lineHeight: 26,
  },
  controlsContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    backgroundColor: colors.bg.primary,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.neutral.sand,
  },
  dotActive: {
    width: 24,
    backgroundColor: colors.accent.primary,
  },
  quizContainer: {
    flex: 1,
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  quizTitle: {
    ...typography.displaySmall,
    color: colors.text.primary,
    marginBottom: 8,
  },
  quizSubtitle: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    marginBottom: 32,
  },
  preferencesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 40,
  },
  preferenceChip: {
    marginBottom: 4,
  },
  sizeLabel: {
    ...typography.labelMedium,
    color: colors.text.tertiary,
    marginBottom: 16,
  },
  sizesContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  bottomContainer: {
    paddingHorizontal: 20,
  },
});
