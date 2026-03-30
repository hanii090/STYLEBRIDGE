// app/onboarding/slides.tsx — Editorial onboarding slides (light bottom panel)
import React, { useRef, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, Pressable, Image, useWindowDimensions,
} from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
  useAnimatedStyle,
  interpolate,
  Extrapolation,
  FadeInDown,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { fonts } from '../../theme/typography';
import { colors } from '../../theme/colors';
import { ArrowRight } from '../../icons';

const SLIDE_IMAGES: Record<number, any> = {
  1: require('../../assets/images/slide1.png'),
  2: require('../../assets/images/slide2.png'),
  3: require('../../assets/images/slide3.png'),
};

const SLIDES = [
  {
    id: 1,
    tag: 'DISCOVER',
    title: 'Screenshot\nAny Look',
    subtitle: 'See an outfit on TikTok, Instagram, or Pinterest? Screenshot it and bring it to Zeba.',
    accent: colors.accent.primary,
    gradient: [colors.accent.gradient1, colors.accent.gradient2] as const,
  },
  {
    id: 2,
    tag: 'AI TRY-ON',
    title: 'Try It On\nYourself',
    subtitle: 'Upload your photo — our AI perfectly fits the outfit onto your body while preserving your features.',
    accent: '#5B9E8A',
    gradient: ['#5B9E8A', '#3D7A66'] as const,
  },
  {
    id: 3,
    tag: 'SHOP LOCAL',
    title: 'Shop Pakistani\nFashion',
    subtitle: 'Browse Khaadi, Maria.B, Sana Safinaz, Sapphire and more — find similar styles to buy.',
    accent: colors.metallic.gold,
    gradient: ['#D4AF37', '#B8962E'] as const,
  },
];

const BOTTOM_PANEL_HEIGHT = 180;

function AnimatedDot({ index, scrollX, W }: { index: number; scrollX: any; W: number }) {
  const style = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * W, index * W, (index + 1) * W];
    const width = interpolate(scrollX.value, inputRange, [6, 24, 6], Extrapolation.CLAMP);
    const opacity = interpolate(scrollX.value, inputRange, [0.3, 1, 0.3], Extrapolation.CLAMP);
    return { width, opacity };
  });
  return <Animated.View style={[styles.dot, style]} />;
}

function SlideContent({ slide, isActive, H }: { slide: typeof SLIDES[0]; isActive: boolean; H: number }) {
  const image = SLIDE_IMAGES[slide.id];
  const imageHeight = H - BOTTOM_PANEL_HEIGHT;
  return (
    <View style={{ width: undefined, height: imageHeight }}>
      {/* Full-bleed image */}
      {image && (
        <Image
          source={image}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      )}

      {/* Warm-white fade at bottom — image blends into the panel */}
      <LinearGradient
        colors={['transparent', 'rgba(250,248,245,0.45)', 'rgba(250,248,245,0.88)', '#FAF8F5']}
        style={[StyleSheet.absoluteFill, { top: imageHeight * 0.45 }]}
        locations={[0, 0.45, 0.78, 1]}
      />

      {/* Text anchored at bottom of image area */}
      <View style={styles.textArea}>
        {/* Tag pill */}
        {isActive ? (
          <Animated.View
            entering={FadeInDown.delay(80).duration(320)}
            style={[styles.tagPill, { borderColor: slide.accent + '60', backgroundColor: slide.accent + '15' }]}
          >
            <Text style={[styles.tagText, { color: slide.accent }]}>{slide.tag}</Text>
          </Animated.View>
        ) : (
          <View style={[styles.tagPill, { borderColor: slide.accent + '60', backgroundColor: slide.accent + '15' }]}>
            <Text style={[styles.tagText, { color: slide.accent }]}>{slide.tag}</Text>
          </View>
        )}

        {/* Title */}
        {isActive ? (
          <Animated.Text entering={FadeInDown.delay(160).duration(340)} style={styles.title}>
            {slide.title}
          </Animated.Text>
        ) : (
          <Text style={styles.title}>{slide.title}</Text>
        )}

        {/* Subtitle */}
        {isActive ? (
          <Animated.Text entering={FadeInDown.delay(260).duration(340)} style={styles.subtitle}>
            {slide.subtitle}
          </Animated.Text>
        ) : (
          <Text style={styles.subtitle}>{slide.subtitle}</Text>
        )}
      </View>
    </View>
  );
}

export default function SlidesScreen() {
  const { width: W, height: H } = useWindowDimensions();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<any>(null);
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
      {/* Light background behind the panel */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#FAF8F5' }]} />

      {/* Skip button */}
      <Pressable
        style={[styles.skipBtn, { top: insets.top + 14 }]}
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
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={scrollHandler}
        onMomentumScrollEnd={onMomentumEnd}
        scrollEventThrottle={16}
        style={{ flex: 1 }}
        decelerationRate="fast"
      >
        {SLIDES.map((s, i) => (
          <View key={s.id} style={{ width: W }}>
            <SlideContent slide={s} isActive={current === i} H={H} />
          </View>
        ))}
      </Animated.ScrollView>

      {/* Bottom panel — light */}
      <View style={[styles.bottomSection, { paddingBottom: insets.bottom + 20 }]}>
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
            <ArrowRight size={18} color="#FFFFFF" weight="bold" />
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  skipBtn: {
    position: 'absolute',
    right: 22,
    zIndex: 10,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: 'rgba(26,17,8,0.06)',
  },
  skipText: {
    fontFamily: fonts.sans.medium,
    fontSize: 13,
    color: colors.text.secondary,
    letterSpacing: 0.2,
  },
  textArea: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 28,
    paddingBottom: 20,
    gap: 12,
  },
  tagPill: {
    alignSelf: 'flex-start',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
  },
  tagText: {
    fontFamily: fonts.sans.bold,
    fontSize: 10,
    letterSpacing: 2.0,
  },
  title: {
    fontFamily: fonts.serif.semiBold,
    fontSize: 36,
    color: colors.text.primary,
    lineHeight: 44,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: fonts.sans.regular,
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 22,
  },
  bottomSection: {
    paddingHorizontal: 24,
    paddingTop: 12,
    gap: 12,
    backgroundColor: '#FAF8F5',
    height: BOTTOM_PANEL_HEIGHT,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.accent.primary,
  },
  ctaBtn: {
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 6,
  },
  ctaGrad: {
    paddingVertical: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  ctaText: {
    fontFamily: fonts.sans.semiBold,
    color: '#FFFFFF',
    fontSize: 16,
    letterSpacing: 0.3,
  },
});
