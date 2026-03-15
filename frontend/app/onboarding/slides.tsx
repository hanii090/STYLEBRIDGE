// app/onboarding/slides.tsx — 3 focused try-on slides
import React, { useRef, useState } from 'react';
import {
  View, Text, StyleSheet, Pressable, ScrollView, useWindowDimensions,
} from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { typography } from '../../theme/typography';
import { colors } from '../../theme/colors';
import { Camera, Sparkle, Crown } from '../../icons';

const SLIDES = [
  {
    id: 1,
    tag: 'DISCOVER',
    icon: Camera,
    title: 'Screenshot\nAny Look',
    subtitle: 'See an outfit on TikTok, Instagram or Pinterest? Screenshot it and upload it in seconds.',
    gradientColors: ['#1A0F0A', '#3D1F10'] as const,
    accent: '#C9864A',
  },
  {
    id: 2,
    tag: 'TRY ON',
    icon: Sparkle,
    title: 'Try It On\nYourself',
    subtitle: 'Upload your own photo — AI swaps the exact clothes from the screenshot onto you. Your face, your body, new outfit.',
    gradientColors: ['#0A1A14', '#1A3D2C'] as const,
    accent: '#5B9E8A',
  },
  {
    id: 3,
    tag: 'GO PRO',
    icon: Crown,
    title: 'Unlimited Looks,\nOne Subscription',
    subtitle: 'Get 1 free try-on per day. Go Pro for unlimited AI try-ons, priority processing, and no ads — ever.',
    gradientColors: ['#150A1A', '#2E1040'] as const,
    accent: '#C9A96E',
  },
];

export default function SlidesScreen() {
  const { width: W, height: H } = useWindowDimensions();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const [current, setCurrent] = useState(0);
  const scrollX = useSharedValue(0);
  const isSmall = W < 375;
  const isLarge = W >= 430;

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => { scrollX.value = e.contentOffset.x; },
  });

  const onMomentumEnd = (e: any) => {
    setCurrent(Math.round(e.nativeEvent.contentOffset.x / W));
  };

  const goNext = () => {
    if (current < SLIDES.length - 1) {
      scrollRef.current?.scrollTo({ x: (current + 1) * W, animated: true });
    } else {
      router.push('/onboarding/quiz');
    }
  };

  const slide = SLIDES[current];

  return (
    <View style={styles.container}>
      {/* Full-bleed gradient slides */}
      <Animated.ScrollView
        ref={scrollRef as any}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={scrollHandler}
        onMomentumScrollEnd={onMomentumEnd}
        scrollEventThrottle={16}
        style={StyleSheet.absoluteFillObject}
      >
        {SLIDES.map((s) => (
          <View key={s.id} style={{ width: W, height: H }}>
            <LinearGradient
              colors={[...s.gradientColors]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFillObject}
            />
            {/* Large central icon */}
            <View style={styles.emojiContainer}>
              <View style={[styles.emojiRing, { borderColor: s.accent + '40' }]}>
                <s.icon size={64} color={s.accent} />
              </View>
            </View>
          </View>
        ))}
      </Animated.ScrollView>

      {/* Tag pill */}
      <View style={[styles.tagPill, { top: insets.top + 20, borderColor: slide.accent + '50', backgroundColor: slide.accent + '20' }]}>
        <Text style={[styles.tagText, { color: slide.accent }]}>{slide.tag}</Text>
      </View>

      {/* Skip */}
      <Pressable
        style={[styles.skipBtn, { top: insets.top + 16 }]}
        onPress={() => router.push('/onboarding/quiz')}
      >
        <Text style={styles.skipText}>Skip</Text>
      </Pressable>

      {/* Content card */}
      <View style={[styles.card, { paddingBottom: insets.bottom + (isSmall ? 22 : 32) }]}>
        {/* Dots */}
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                i === current
                  ? { width: 24, backgroundColor: slide.accent }
                  : { width: 8, backgroundColor: 'rgba(255,255,255,0.25)' },
              ]}
            />
          ))}
        </View>

        <Text
          style={[
            styles.title,
            { fontSize: isSmall ? 26 : isLarge ? 34 : 30, lineHeight: isSmall ? 32 : isLarge ? 42 : 38 },
          ]}
        >
          {slide.title}
        </Text>
        <Text
          style={[
            styles.subtitle,
            { fontSize: isSmall ? 15 : 17, lineHeight: isSmall ? 23 : 26, marginBottom: isSmall ? 24 : 32 },
          ]}
        >
          {slide.subtitle}
        </Text>

        <Pressable
          style={[styles.nextBtn, { backgroundColor: slide.accent }]}
          onPress={goNext}
        >
          <Text style={styles.nextText}>
            {current === SLIDES.length - 1 ? 'Get Started →' : 'Next'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1E160F' },
  emojiContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 200,
  },
  emojiRing: {
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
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
    letterSpacing: 2,
    fontSize: 10,
    fontFamily: 'DMSans_700Bold',
  },
  skipBtn: {
    position: 'absolute',
    right: 24,
    zIndex: 10,
    padding: 8,
  },
  skipText: { ...typography.bodyMedium, color: 'rgba(255,255,255,0.6)' },
  card: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 28,
    paddingTop: 28,
  },
  dots: { flexDirection: 'row', gap: 6, marginBottom: 20 },
  dot: { height: 4, borderRadius: 2 },
  title: {
    ...typography.displayMedium,
    color: '#FAF7F0',
    marginBottom: 12,
    fontSize: 30,
  },
  subtitle: {
    ...typography.bodyLarge,
    color: 'rgba(250,247,240,0.75)',
    lineHeight: 26,
    marginBottom: 32,
  },
  nextBtn: {
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
  },
  nextText: {
    ...typography.labelLarge,
    color: colors.text.inverse,
    fontSize: 16,
  },
});
