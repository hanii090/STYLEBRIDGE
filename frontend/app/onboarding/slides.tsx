// app/onboarding/slides.tsx — 5 full-bleed image slides with parallax + haptics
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
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { typography } from '../../theme/typography';
import { colors } from '../../theme/colors';

const SLIDE_IMAGES = [
  require('../../public/slide1.png'),
  require('../../public/slide2.png'),
  require('../../public/slide3.png'),
  require('../../public/slide4.png'),
  require('../../public/slide5.png'),
];

const SLIDES = [
  {
    id: 1,
    tag: 'DISCOVER',
    title: 'Screenshot\nAny Look',
    subtitle: 'See an outfit on TikTok, Instagram or Pinterest? Screenshot it and try it on instantly.',
    accent: colors.accent.primary,
  },
  {
    id: 2,
    tag: 'AI TRY-ON',
    title: 'Try It On\nYourself',
    subtitle: 'Upload your photo — AI swaps the exact clothes onto you. Your face, your body, new outfit.',
    accent: '#5B9E8A',
  },
  {
    id: 3,
    tag: 'STYLE',
    title: 'Curated For\nYour Taste',
    subtitle: 'Gender-specific outfit suggestions from top Pakistani and international brands.',
    accent: colors.metallic.gold,
  },
  {
    id: 4,
    tag: 'SAVE',
    title: 'Build Your\nLook Book',
    subtitle: 'Save your favourite try-on results, share with friends, and revisit anytime.',
    accent: colors.metallic.rose,
  },
  {
    id: 5,
    tag: 'GO PRO',
    title: 'Unlimited Looks,\nOne Subscription',
    subtitle: 'Get 1 free try-on per day. Go Pro for unlimited AI try-ons, priority processing, and no ads.',
    accent: colors.metallic.gold,
  },
];

function AnimatedDot({ index, scrollX, W, accentColor }: { index: number; scrollX: any; W: number; accentColor: string }) {
  const style = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * W, index * W, (index + 1) * W];
    const width = interpolate(scrollX.value, inputRange, [8, 28, 8], Extrapolation.CLAMP);
    const opacity = interpolate(scrollX.value, inputRange, [0.3, 1, 0.3], Extrapolation.CLAMP);
    return { width, opacity };
  });
  return (
    <Animated.View style={[styles.dot, { backgroundColor: accentColor }, style]} />
  );
}

function ParallaxImage({ index, scrollX, W, H, source }: { index: number; scrollX: any; W: number; H: number; source: any }) {
  const style = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * W, index * W, (index + 1) * W];
    const translateX = interpolate(scrollX.value, inputRange, [-W * 0.15, 0, W * 0.15], Extrapolation.CLAMP);
    const scale = interpolate(scrollX.value, inputRange, [1.1, 1, 1.1], Extrapolation.CLAMP);
    return { transform: [{ translateX }, { scale }] };
  });
  return (
    <Animated.View style={[{ width: W, height: H, overflow: 'hidden' }, style]}>
      <Image
        source={source}
        style={{ width: W, height: H }}
        resizeMode="cover"
      />
    </Animated.View>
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
  const isSmall = W < 375;
  const isLarge = W >= 430;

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
      {/* Full-bleed image slides with parallax */}
      <Animated.ScrollView
        ref={scrollRef as any}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={scrollHandler}
        onMomentumScrollEnd={onMomentumEnd}
        scrollEventThrottle={16}
        style={StyleSheet.absoluteFillObject}
        decelerationRate="fast"
      >
        {SLIDES.map((s, i) => (
          <View key={s.id} style={{ width: W, height: H, overflow: 'hidden' }}>
            <ParallaxImage index={i} scrollX={scrollX} W={W} H={H} source={SLIDE_IMAGES[i]} />
          </View>
        ))}
      </Animated.ScrollView>

      {/* Gradient overlay — heavier at bottom for text readability */}
      <LinearGradient
        colors={[
          'rgba(10,8,6,0.35)',
          'rgba(10,8,6,0.0)',
          'rgba(10,8,6,0.55)',
          'rgba(10,8,6,0.95)',
        ]}
        locations={[0, 0.3, 0.6, 1]}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />

      {/* Tag pill */}
      <View style={[styles.tagPill, { top: insets.top + 20, borderColor: slide.accent + '50', backgroundColor: slide.accent + '22' }]}>
        <Text style={[styles.tagText, { color: slide.accent }]}>{slide.tag}</Text>
      </View>

      {/* Skip */}
      <Pressable
        style={[styles.skipBtn, { top: insets.top + 16 }]}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.push('/onboarding/quiz');
        }}
        hitSlop={12}
      >
        <Text style={styles.skipText}>Skip</Text>
      </Pressable>

      {/* Bottom content */}
      <View style={[styles.card, { paddingBottom: insets.bottom + (isSmall ? 22 : 32) }]}>
        {/* Animated dots */}
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <AnimatedDot key={i} index={i} scrollX={scrollX} W={W} accentColor={slide.accent} />
          ))}
        </View>

        <Text
          style={[
            styles.title,
            { fontSize: isSmall ? 26 : isLarge ? 36 : 32, lineHeight: isSmall ? 32 : isLarge ? 44 : 40 },
          ]}
        >
          {slide.title}
        </Text>
        <Text
          style={[
            styles.subtitle,
            { fontSize: isSmall ? 14 : 16, lineHeight: isSmall ? 22 : 25, marginBottom: isSmall ? 24 : 32 },
          ]}
        >
          {slide.subtitle}
        </Text>

        <Pressable
          style={[styles.nextBtn, { backgroundColor: slide.accent }]}
          onPress={goNext}
        >
          <Text style={styles.nextText}>
            {current === SLIDES.length - 1 ? 'Get Started' : 'Next'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0806' },
  tagPill: {
    position: 'absolute',
    left: 24,
    zIndex: 10,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
  },
  tagText: {
    ...typography.labelSmall,
    letterSpacing: 2.5,
    fontSize: 10,
    fontFamily: 'DMSans_700Bold',
  },
  skipBtn: {
    position: 'absolute',
    right: 24,
    zIndex: 10,
    padding: 8,
  },
  skipText: { ...typography.bodyMedium, color: 'rgba(255,255,255,0.6)', fontFamily: 'DMSans_500Medium' },
  card: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 28,
    paddingTop: 24,
  },
  dots: { flexDirection: 'row', gap: 6, marginBottom: 22 },
  dot: { height: 4, borderRadius: 2 },
  title: {
    ...typography.displayMedium,
    color: '#FAF7F0',
    marginBottom: 10,
    fontSize: 32,
  },
  subtitle: {
    ...typography.bodyMedium,
    color: 'rgba(250,247,240,0.7)',
    lineHeight: 25,
    marginBottom: 32,
  },
  nextBtn: {
    borderRadius: 20,
    paddingVertical: 18,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  nextText: {
    ...typography.labelLarge,
    color: colors.text.inverse,
    fontSize: 16,
    letterSpacing: 0.5,
  },
});
