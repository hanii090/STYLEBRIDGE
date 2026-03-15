// app/onboarding/index.tsx — Cinematic welcome screen with Unsplash hero
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { typography, fonts } from '../../theme/typography';
import * as Haptics from 'expo-haptics';


const HERO_IMAGE = 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&q=80';

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const heroOpacity = useSharedValue(0);
  const logoOpacity = useSharedValue(0);
  const logoScale   = useSharedValue(0.85);
  const pillOpacity = useSharedValue(0);
  const textOpacity = useSharedValue(0);
  const tagOpacity  = useSharedValue(0);
  const btnOpacity  = useSharedValue(0);

  useEffect(() => {
    heroOpacity.value = withTiming(1, { duration: 1000 });
    logoScale.value   = withDelay(300, withSpring(1, { damping: 14, stiffness: 120 }));
    logoOpacity.value = withDelay(300, withTiming(1, { duration: 600 }));
    pillOpacity.value = withDelay(600, withTiming(1, { duration: 400 }));
    textOpacity.value = withDelay(750, withTiming(1, { duration: 500 }));
    tagOpacity.value  = withDelay(1000, withTiming(1, { duration: 500 }));
    btnOpacity.value  = withDelay(1250, withTiming(1, { duration: 400 }));
  }, []);

  const heroStyle = useAnimatedStyle(() => ({ opacity: heroOpacity.value }));
  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));
  const pillStyle = useAnimatedStyle(() => ({ opacity: pillOpacity.value }));
  const textStyle = useAnimatedStyle(() => ({ opacity: textOpacity.value }));
  const tagStyle  = useAnimatedStyle(() => ({ opacity: tagOpacity.value }));
  const btnStyle  = useAnimatedStyle(() => ({ opacity: btnOpacity.value }));

  return (
    <View style={styles.container}>
      {/* Full-bleed hero image */}
      <Animated.View style={[StyleSheet.absoluteFillObject, heroStyle]}>
        <Image
          source={{ uri: HERO_IMAGE }}
          style={StyleSheet.absoluteFillObject}
          resizeMode="cover"
        />
      </Animated.View>

      {/* Gradient overlay — light at top, heavy at bottom */}
      <LinearGradient
        colors={[
          'rgba(10,8,6,0.45)',
          'rgba(10,8,6,0.05)',
          'rgba(10,8,6,0.7)',
          'rgba(10,8,6,0.97)',
        ]}
        locations={[0, 0.28, 0.62, 1]}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Top bar: logo + brand name */}
      <Animated.View style={[styles.topBar, { paddingTop: insets.top + 20 }, logoStyle]}>
        <LinearGradient
          colors={[colors.accent.gradient1, colors.accent.gradient2]}
          style={styles.logoMark}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Text style={styles.logoLetters}>J</Text>
        </LinearGradient>
        <Text style={styles.brandLabel}>JHALAK</Text>
      </Animated.View>

      {/* Bottom content area */}
      <View style={[styles.bottomContent, { paddingBottom: insets.bottom + 36 }]}>
        {/* Category pill */}
        <Animated.View style={[styles.categoryPill, pillStyle]}>
          <Text style={styles.categoryText}>FASHION · CULTURE · AI</Text>
        </Animated.View>

        {/* Headline */}
        <Animated.View style={textStyle}>
          <Text style={styles.headline}>Where cultures{'\n'}meet, style{'\n'}translates.</Text>
        </Animated.View>

        {/* Subtext */}
        <Animated.View style={tagStyle}>
          <Text style={styles.subtext}>
            Discover Pakistani fashion, translate outfits between cultures, and try on looks — virtually.
          </Text>
        </Animated.View>

        {/* CTAs */}
        <Animated.View style={[styles.btnWrap, btnStyle]}>
          <Pressable
            style={styles.ctaBtn}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); router.push('/onboarding/slides'); }}
          >
            <LinearGradient
              colors={[colors.accent.gradient1, colors.accent.gradient2]}
              style={styles.ctaGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.ctaText}>Discover Your Style</Text>
            </LinearGradient>
          </Pressable>

          <Pressable
            style={styles.skipBtn}
            onPress={() => router.push('/onboarding/auth-choice')}
          >
            <Text style={styles.skipText}>I already have an account</Text>
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0806',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 24,
    zIndex: 10,
  },
  logoMark: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  logoLetters: {
    fontSize: 18,
    fontFamily: fonts.logo.regular,
    color: colors.text.inverse,
    letterSpacing: 0.5,
  },
  brandLabel: {
    fontFamily: fonts.logo.regular,
    fontSize: 18,
    letterSpacing: 1.5,
    color: 'rgba(255,255,255,0.75)',
  },
  bottomContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 28,
    gap: 16,
  },
  categoryPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  categoryText: {
    ...typography.labelSmall,
    fontSize: 9,
    letterSpacing: 2.5,
    color: 'rgba(255,255,255,0.8)',
  },
  headline: {
    fontSize: 40,
    fontFamily: 'CormorantGaramond_700Bold',
    color: '#FAF7F0',
    lineHeight: 46,
    letterSpacing: -0.5,
  },
  subtext: {
    ...typography.bodyMedium,
    color: 'rgba(250,247,240,0.6)',
    lineHeight: 22,
  },
  btnWrap: {
    gap: 14,
    marginTop: 4,
  },
  ctaBtn: { width: '100%', borderRadius: 16, overflow: 'hidden' },
  ctaGrad: {
    paddingVertical: 18,
    alignItems: 'center',
    borderRadius: 16,
  },
  ctaText: {
    ...typography.labelLarge,
    color: colors.text.inverse,
    fontSize: 16,
    letterSpacing: 0.3,
  },
  skipBtn: { alignItems: 'center', paddingVertical: 8 },
  skipText: {
    ...typography.bodyMedium,
    color: 'rgba(250,247,240,0.5)',
  },
});
