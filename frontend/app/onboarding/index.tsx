// app/onboarding/index.tsx - Onboarding flow
import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  ScrollView,
  Pressable,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  FadeInRight,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import {
  Camera,
  Translate,
  ShoppingBag,
  ArrowRight,
} from 'phosphor-react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, radius } from '../../theme/spacing';
import { GlassButton, GlassChip } from '../../components/ui';
import { useStore } from '../../store/useStore';
import { onboardingSlides } from '../../constants/onboarding';
import { stylePreferences, sizes } from '../../constants/demo-data';
import { springs } from '../../animations/springs';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function OnboardingScreen() {
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [showQuiz, setShowQuiz] = useState(false);
  const [selectedPreferences, setSelectedPreferences] = useState<string[]>([]);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const { setHasCompletedOnboarding, setUserProfile } = useStore();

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

  const getSlideIcon = (index: number) => {
    const iconProps = { size: 64, color: colors.metallic.gold, weight: 'duotone' as const };
    switch (index) {
      case 0:
        return <Camera {...iconProps} />;
      case 1:
        return <Translate {...iconProps} />;
      case 2:
        return <ShoppingBag {...iconProps} />;
      default:
        return <Camera {...iconProps} />;
    }
  };

  if (showQuiz) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={[colors.bg.gradient1, colors.bg.gradient2]}
          style={StyleSheet.absoluteFillObject}
        />
        
        <Animated.View 
          entering={FadeInUp.delay(100).springify()}
          style={styles.quizContainer}
        >
          <Text style={styles.quizTitle}>What brings you to Style Bridge?</Text>
          <Text style={styles.quizSubtitle}>Select all that apply</Text>
          
          <View style={styles.preferencesContainer}>
            {stylePreferences.map((pref, index) => (
              <Animated.View
                key={pref}
                entering={FadeInUp.delay(150 + index * 50).springify()}
              >
                <GlassChip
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
                <GlassChip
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
          style={styles.bottomContainer}
        >
          <GlassButton
            title="Let's go →"
            onPress={handleComplete}
          />
        </Animated.View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[colors.bg.gradient1, colors.bg.gradient2]}
        style={StyleSheet.absoluteFillObject}
      />
      
      {/* Skip button */}
      <Pressable style={styles.skipButton} onPress={handleSkip}>
        <Text style={styles.skipText}>Skip</Text>
      </Pressable>
      
      {/* Slides */}
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={styles.slidesContainer}
      >
        {onboardingSlides.map((slide, index) => (
          <View key={slide.id} style={styles.slide}>
            {/* Gradient orb */}
            <LinearGradient
              colors={[slide.gradientColor, 'transparent']}
              style={styles.gradientOrb}
            />
            
            {/* Icon */}
            <Animated.View
              entering={FadeInRight.delay(200).springify()}
              style={styles.iconContainer}
            >
              {getSlideIcon(index)}
            </Animated.View>
            
            {/* Content */}
            <Animated.View
              entering={FadeInUp.delay(300).springify()}
              style={styles.slideContent}
            >
              <Text style={styles.slideTitle}>{slide.title}</Text>
              <Text style={styles.slideSubtitle}>{slide.subtitle}</Text>
            </Animated.View>
          </View>
        ))}
      </ScrollView>
      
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
      <View style={styles.bottomContainer}>
        <GlassButton
          title={currentSlide === onboardingSlides.length - 1 ? "Get Started" : "Next"}
          onPress={handleNext}
          icon={<ArrowRight size={20} color="#FFF" weight="bold" />}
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
    top: 60,
    right: 20,
    zIndex: 10,
    padding: 8,
  },
  skipText: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
  },
  slidesContainer: {
    flex: 1,
  },
  slide: {
    width: SCREEN_WIDTH,
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  gradientOrb: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    opacity: 0.2,
    top: '15%',
  },
  iconContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colors.glass.bg,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 48,
    borderWidth: 1,
    borderColor: colors.glass.border,
  },
  slideContent: {
    alignItems: 'center',
  },
  slideTitle: {
    ...typography.displayMedium,
    color: colors.text.primary,
    textAlign: 'center',
    marginBottom: 16,
  },
  slideSubtitle: {
    ...typography.bodyLarge,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 26,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 32,
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.text.tertiary,
  },
  dotActive: {
    width: 24,
    backgroundColor: colors.accent.primary,
  },
  bottomContainer: {
    paddingHorizontal: 20,
    paddingBottom: 48,
  },
  quizContainer: {
    flex: 1,
    paddingTop: 100,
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
    gap: 12,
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
    gap: 12,
  },
});
