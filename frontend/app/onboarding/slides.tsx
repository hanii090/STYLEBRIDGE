// app/onboarding/slides.tsx — Professional onboarding slides
import React, { useRef, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, Pressable, ScrollView, useWindowDimensions, Image,
} from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
  useAnimatedStyle,
  interpolate,
  Extrapolation,
  FadeIn,
  FadeInDown,
  FadeInUp,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { typography, fonts } from '../../theme/typography';
import { colors } from '../../theme/colors';
import { ArrowRight, Camera, Sparkle, TShirt } from '../../icons';

const SLIDE_IMAGES: Record<number, any> = {
  1: require('../../assets/images/slide1.png'),
  2: require('../../assets/images/slide2.png'),
  3: require('../../assets/images/slide3.png'),
};

const SLIDES = [
  {
    id: 1,
    icon: Camera,
    tag: 'DISCOVER',
    title: 'Screenshot\nAny Look',
    subtitle: 'See an outfit on TikTok, Instagram, or Pinterest? Screenshot it and bring it to Zeba.',
    accent: colors.accent.primary,
    gradient: ['#B78762', '#96704D'] as const,
  },
  {
    id: 2,
    icon: Sparkle,
    tag: 'AI TRY-ON',
    title: 'Try It On\nYourself',
    subtitle: 'Upload your photo — our AI perfectly fits the outfit onto your body while preserving your features.',
    accent: '#5B9E8A',
    gradient: ['#5B9E8A', '#3D7A66'] as const,
  },
  {
    id: 3,
    icon: TShirt,
    tag: 'SHOP LOCAL',
    title: 'Shop Pakistani\nFashion',
    subtitle: 'Browse Khaadi, Maria.B, Sana Safinaz, Sapphire and more — find similar styles to buy.',
    accent: colors.metallic.gold,
    gradient: ['#D4AF37', '#B8962E'] as const,
  },
];

function AnimatedDot({ index, scrollX, W }: { index: number; scrollX: any; W: number }) {
  const style = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * W, index * W, (index + 1) * W];
    const width = interpolate(scrollX.value, inputRange, [8, 32, 8], Extrapolation.CLAMP);
    const opacity = interpolate(scrollX.value, inputRange, [0.3, 1, 0.3], Extrapolation.CLAMP);
    return { width, opacity };
  });
  return (
    <Animated.View style={[styles.dot, style]} />
  );
}

function SlideContent({ slide, isActive }: { slide: typeof SLIDES[0]; isActive: boolean }) {
  const Icon = slide.icon;
  const slideImage = SLIDE_IMAGES[slide.id];
  
  return (
    <View style={styles.slideContent}>
      {/* Background image */}
      {slideImage && (
        <Animated.View
          entering={isActive ? FadeIn.delay(50).duration(500) : undefined}
          style={styles.slideImageWrap}
        >
          <Image
            source={slideImage}
            style={styles.slideImage}
            resizeMode="cover"
          />
          <LinearGradient
            colors={['transparent', 'rgba(13,11,9,0.85)', '#0D0B09'] as const}
            style={styles.slideImageGradient}
            locations={[0, 0.6, 1]}
          />
        </Animated.View>
      )}

      {/* Text content pushed to bottom */}
      <View style={styles.slideTextArea}>
        {/* Icon + Tag row */}
        <Animated.View 
          entering={isActive ? FadeInDown.delay(200).duration(400) : undefined}
          style={styles.slideTagRow}
        >
          <View style={[styles.iconWrapper, { backgroundColor: slide.accent + '15' }]}>
            <Icon size={24} color={slide.accent} weight="fill" />
          </View>
          <View style={[styles.tagPill, { borderColor: slide.accent + '40', backgroundColor: slide.accent + '10' }]}>
            <Text style={[styles.tagText, { color: slide.accent }]}>{slide.tag}</Text>
          </View>
        </Animated.View>
        
        {/* Title */}
        <Animated.Text 
          entering={isActive ? FadeInDown.delay(300).duration(400) : undefined}
          style={styles.title}
        >
          {slide.title}
        </Animated.Text>
        
        {/* Subtitle */}
        <Animated.Text 
          entering={isActive ? FadeInDown.delay(400).duration(400) : undefined}
          style={styles.subtitle}
        >
          {slide.subtitle}
        </Animated.Text>
      </View>
    </View>
  );
}

export default function SlidesScreen() {
  const { width: W, height: H } = useWindowDimensions();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const [current, setCurrent] = useState(0);
  const scrollX = useSharedValue(0);
  const prevIndex = useRef(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => { scrollX.value = e.contentOffset.x; },
  });

  const onMomentumEnd = useCallback((e: any) => {
    const newIndex = Math.round(e.nativeEvent.contentOffset.x / W);
    if (newIndex !== prevIndex.current) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      prevIndex.current = newIndex;
    }
    setCurrent(newIndex);
  }, [W]);

  const goNext = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (current < SLIDES.length - 1) {
      scrollRef.current?.scrollTo({ x: (current + 1) * W, animated: true });
    } else {
      router.push('/onboarding/quiz');
    }
  }, [current, W]);

  const slide = SLIDES[current];

  return (
    <View style={styles.container}>
      {/* Background gradient based on current slide */}
      <LinearGradient
        colors={['#0D0B09', '#1A1512', '#0D0B09']}
        style={StyleSheet.absoluteFillObject}
      />
      
      {/* Accent glow */}
      <View style={[styles.glowCircle, { backgroundColor: slide.accent, opacity: 0.08 }]} />

      {/* Skip button */}
      <Pressable
        style={[styles.skipBtn, { top: insets.top + 12 }]}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.push('/onboarding/quiz');
        }}
        hitSlop={12}
      >
        <Text style={styles.skipText}>Skip</Text>
      </Pressable>

      {/* Slides */}
      <Animated.ScrollView
        ref={scrollRef as any}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={scrollHandler}
        onMomentumScrollEnd={onMomentumEnd}
        scrollEventThrottle={16}
        style={styles.scrollView}
        contentContainerStyle={{ paddingTop: insets.top + 80 }}
        decelerationRate="fast"
      >
        {SLIDES.map((s, i) => (
          <View key={s.id} style={{ width: W }}>
            <SlideContent slide={s} isActive={current === i} />
          </View>
        ))}
      </Animated.ScrollView>

      {/* Bottom section */}
      <View style={[styles.bottomSection, { paddingBottom: insets.bottom + 24 }]}>
        {/* Progress dots */}
        <View style={styles.dotsContainer}>
          {SLIDES.map((_, i) => (
            <AnimatedDot key={i} index={i} scrollX={scrollX} W={W} />
          ))}
        </View>

        {/* CTA Button */}
        <Pressable style={styles.ctaBtn} onPress={goNext}>
          <LinearGradient
            colors={slide.gradient}
            style={styles.ctaGrad}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.ctaText}>
              {current === SLIDES.length - 1 ? 'Get Started' : 'Continue'}
            </Text>
            <ArrowRight size={20} color="#FFFFFF" weight="bold" />
          </LinearGradient>
        </Pressable>

        {/* Page indicator */}
        <Text style={styles.pageIndicator}>
          {current + 1} of {SLIDES.length}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#0D0B09',
  },
  glowCircle: {
    position: 'absolute',
    top: '15%',
    left: '50%',
    marginLeft: -150,
    width: 300,
    height: 300,
    borderRadius: 150,
  },
  skipBtn: {
    position: 'absolute',
    right: 24,
    zIndex: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  skipText: { 
    fontFamily: fonts.sans.medium,
    fontSize: 14, 
    color: 'rgba(255,255,255,0.6)',
    letterSpacing: 0.3,
  },
  scrollView: {
    flex: 1,
  },
  slideContent: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 32,
    paddingBottom: 20,
  },
  slideImageWrap: {
    position: 'absolute',
    top: -80,
    left: 0,
    right: 0,
    height: '70%',
  },
  slideImage: {
    width: '100%',
    height: '100%',
  },
  slideImageGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '60%',
  },
  slideTextArea: {
    gap: 12,
    alignItems: 'flex-start',
  },
  slideTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  iconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagPill: {
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
  },
  tagText: {
    fontFamily: fonts.sans.bold,
    fontSize: 11,
    letterSpacing: 2,
  },
  title: {
    fontFamily: fonts.logo.regular,
    fontSize: 40,
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 48,
    marginBottom: 20,
  },
  subtitle: {
    fontFamily: fonts.sans.regular,
    fontSize: 16,
    color: 'rgba(255,255,255,0.6)',
    textAlign: 'center',
    lineHeight: 26,
    paddingHorizontal: 8,
  },
  bottomSection: {
    paddingHorizontal: 24,
    gap: 16,
  },
  dotsContainer: { 
    flexDirection: 'row', 
    justifyContent: 'center',
    gap: 8,
  },
  dot: { 
    height: 4, 
    borderRadius: 2,
    backgroundColor: colors.accent.primary,
  },
  ctaBtn: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  ctaGrad: {
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  ctaText: {
    fontFamily: fonts.sans.semiBold,
    color: '#FFFFFF',
    fontSize: 17,
    letterSpacing: 0.5,
  },
  pageIndicator: {
    fontFamily: fonts.sans.regular,
    fontSize: 12,
    color: 'rgba(255,255,255,0.3)',
    textAlign: 'center',
    letterSpacing: 1,
  },
});
