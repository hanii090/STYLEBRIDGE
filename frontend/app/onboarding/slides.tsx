// app/onboarding/slides.tsx — Full-bleed feature slides
import React, { useRef, useState } from 'react';
import {
  View, Text, StyleSheet, Dimensions, Pressable, Image, ScrollView,
} from 'react-native';
import Animated, {
  useAnimatedStyle, useSharedValue, withSpring, interpolate, Extrapolation,
  useAnimatedScrollHandler,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';

const { width: W, height: H } = Dimensions.get('window');

const SLIDES = [
  {
    id: 1,
    title: 'Screenshot Any Look',
    subtitle: 'Spot an outfit on Instagram, TikTok or Pinterest? Screenshot it — StyleBridge does the rest.',
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800',
    accent: '#B17457',
    tag: 'DISCOVER',
  },
  {
    id: 2,
    title: 'AI Translates Your Style',
    subtitle: 'Western to South Asian. Desi to Western. Or beautiful fusion — your choice.',
    image: 'https://images.unsplash.com/photo-1610030181132-dc10eba95a85?w=800',
    accent: '#6B9080',
    tag: 'TRANSLATE',
  },
  {
    id: 3,
    title: 'Shop Real Pakistani Brands',
    subtitle: 'Khaadi, Limelight, Alkaram & more — prices in PKR, direct shop links.',
    image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=800',
    accent: '#C9A96E',
    tag: 'SHOP',
  },
  {
    id: 4,
    title: 'Virtual Try-On',
    subtitle: 'Upload your photo and see how any outfit looks on you before buying.',
    image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800',
    accent: '#8B7355',
    tag: 'TRY ON',
  },
  {
    id: 5,
    title: 'Your Digital Wardrobe',
    subtitle: 'Build your closet, generate daily outfits and track what you wear.',
    image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=800',
    accent: '#B17457',
    tag: 'WARDROBE',
  },
];

export default function SlidesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const [current, setCurrent] = useState(0);
  const scrollX = useSharedValue(0);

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

  return (
    <View style={styles.container}>
      {/* Full-bleed slides */}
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
        {SLIDES.map((slide, i) => {
          return (
            <View key={slide.id} style={{ width: W, height: H }}>
              <Image source={{ uri: slide.image }} style={styles.bgImage} resizeMode="cover" />
              <LinearGradient
                colors={['transparent', 'rgba(30,22,15,0.55)', 'rgba(30,22,15,0.92)']}
                style={StyleSheet.absoluteFillObject}
                start={{ x: 0, y: 0.3 }}
                end={{ x: 0, y: 1 }}
              />
            </View>
          );
        })}
      </Animated.ScrollView>

      {/* Tag pill */}
      <View style={[styles.tagPill, { top: insets.top + 20 }]}>
        <Text style={styles.tagText}>{SLIDES[current].tag}</Text>
      </View>

      {/* Skip */}
      <Pressable
        style={[styles.skipBtn, { top: insets.top + 16 }]}
        onPress={() => router.push('/onboarding/quiz')}
      >
        <Text style={styles.skipText}>Skip</Text>
      </Pressable>

      {/* Content card */}
      <View style={[styles.card, { paddingBottom: insets.bottom + 32 }]}>
        {/* Dots */}
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                i === current
                  ? { width: 24, backgroundColor: SLIDES[current].accent }
                  : { width: 8, backgroundColor: colors.neutral.sand },
              ]}
            />
          ))}
        </View>

        <Text style={styles.title}>{SLIDES[current].title}</Text>
        <Text style={styles.subtitle}>{SLIDES[current].subtitle}</Text>

        <Pressable
          style={[styles.nextBtn, { backgroundColor: SLIDES[current].accent }]}
          onPress={goNext}
        >
          <Text style={styles.nextText}>
            {current === SLIDES.length - 1 ? 'Continue' : 'Next'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1E160F' },
  bgImage: { width: W, height: H },
  tagPill: {
    position: 'absolute',
    left: 24,
    zIndex: 10,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  tagText: {
    ...typography.labelSmall,
    color: '#FFF',
    letterSpacing: 2,
    fontSize: 10,
  },
  skipBtn: {
    position: 'absolute',
    right: 24,
    zIndex: 10,
    padding: 8,
  },
  skipText: { ...typography.bodyMedium, color: 'rgba(255,255,255,0.7)' },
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
    color: '#FFF',
    fontSize: 16,
  },
});
