// app/onboarding/index.tsx — Light welcome screen inspired by Doji
import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Dimensions,
  Image,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withDelay,
  withSpring,
  FadeInDown,
  FadeInUp,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/typography';
import { ArrowRight, Camera, Sparkle, Heart } from '../../icons';
import * as Haptics from 'expo-haptics';

const { width: W, height: H } = Dimensions.get('window');
const HERO_HEIGHT = H * 0.52;

const FEATURES = [
  { icon: Camera,  label: 'Screenshot any outfit from social media', accent: colors.accent.primary },
  { icon: Sparkle, label: 'AI fits it onto your photo instantly',    accent: colors.metallic.gold  },
  { icon: Heart,   label: 'Save & share your best looks',           accent: colors.metallic.rose  },
];

function FeatureRow({ icon: Icon, label, accent, delay }: { icon: React.ComponentType<any>; label: string; accent: string; delay: number }) {
  return (
    <Animated.View entering={FadeInDown.delay(delay).duration(380).springify()} style={styles.featureRow}>
      <View style={[styles.featureIconWrap, { backgroundColor: accent + '18' }]}>
        <Icon size={18} color={accent} weight="fill" />
      </View>
      <Text style={styles.featureLabel}>{label}</Text>
    </Animated.View>
  );
}

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const logoScale = useSharedValue(0.5);
  const logoOpacity = useSharedValue(0);

  useEffect(() => {
    logoScale.value = withDelay(200, withSpring(1, { damping: 12, stiffness: 100 }));
    logoOpacity.value = withDelay(200, withTiming(1, { duration: 450 }));
  }, []);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  return (
    <View style={styles.root}>
      {/* ── Hero image (top 52%) ── */}
      <View style={[styles.heroWrap, { height: HERO_HEIGHT }]}>
        <Image
          source={require('../../assets/images/slide1.png')}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
        {/* Subtle warm fade at bottom of image into the panel */}
        <LinearGradient
          colors={['transparent', 'rgba(250,248,245,0.55)', '#FAF8F5']}
          style={[StyleSheet.absoluteFill, { top: HERO_HEIGHT * 0.5 }]}
          locations={[0, 0.6, 1]}
        />
        {/* Pakistan flag pill — top-left */}
        <Animated.View
          entering={FadeInDown.delay(300).duration(400)}
          style={[styles.flagPill, { top: insets.top + 16 }]}
        >
          <Text style={styles.flagText}>🇵🇰  Virtual Try-On for Pakistan</Text>
        </Animated.View>
      </View>

      {/* ── Light bottom panel ── */}
      <View style={[styles.panel, { paddingBottom: insets.bottom + 28 }]}>
        {/* Logo + brand */}
        <Animated.View style={[styles.brandRow, logoStyle]}>
          <LinearGradient
            colors={[colors.accent.gradient1, colors.accent.gradient2]}
            style={styles.logoMark}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.logoLetter} allowFontScaling={false}>Z</Text>
          </LinearGradient>
          <Text style={styles.brandName} allowFontScaling={false}>Zeba</Text>
        </Animated.View>

        {/* Headline */}
        <Animated.View entering={FadeInDown.delay(380).duration(420)}>
          <Text style={styles.headline}>
            See an outfit online?{' '}
            <Text style={styles.headlineAccent}>Try it on yourself</Text>
            {' '}with AI.
          </Text>
        </Animated.View>

        {/* Feature list */}
        <View style={styles.featureList}>
          {FEATURES.map((f, i) => (
            <FeatureRow key={i} icon={f.icon} label={f.label} accent={f.accent} delay={520 + i * 100} />
          ))}
        </View>

        {/* Trust signal */}
        <Animated.View entering={FadeInUp.delay(820).duration(400)} style={styles.trustRow}>
          <View style={styles.trustDot} />
          <Text style={styles.trustText}>Free to start · Sign up in 30 seconds</Text>
          <View style={styles.trustDot} />
        </Animated.View>

        {/* Primary CTA */}
        <Animated.View entering={FadeInUp.delay(880).duration(440)} style={styles.ctaWrap}>
          <Pressable
            style={styles.ctaBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
              router.push('/onboarding/slides');
            }}
            accessibilityLabel="Get Started"
            accessibilityRole="button"
          >
            <LinearGradient
              colors={[colors.accent.gradient1, colors.accent.gradient2]}
              style={styles.ctaGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.ctaText}>Get Started</Text>
              <ArrowRight size={19} color="#FFFFFF" weight="bold" />
            </LinearGradient>
          </Pressable>
        </Animated.View>

        {/* Sign in link */}
        <Animated.View entering={FadeInUp.delay(960).duration(400)}>
          <Pressable
            style={styles.signInBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              router.push('/onboarding/auth-choice');
            }}
            accessibilityLabel="Sign in to existing account"
            accessibilityRole="button"
          >
            <Text style={styles.signInText}>Already have an account?{'  '}</Text>
            <Text style={styles.signInLink}>Sign In</Text>
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

const LOGO_SIZE = 40;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  heroWrap: {
    width: W,
    overflow: 'hidden',
  },
  flagPill: {
    position: 'absolute',
    left: 20,
    backgroundColor: 'rgba(255,255,255,0.82)',
    borderRadius: 100,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  flagText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 11,
    color: colors.text.primary,
    letterSpacing: 0.3,
  },
  panel: {
    flex: 1,
    backgroundColor: '#FAF8F5',
    paddingHorizontal: 24,
    paddingTop: 8,
    gap: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoMark: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  logoLetter: {
    fontSize: 20,
    fontFamily: fonts.logo.regular,
    color: '#FFFFFF',
    includeFontPadding: false,
  },
  brandName: {
    fontFamily: fonts.logo.regular,
    fontSize: 28,
    color: colors.text.primary,
    letterSpacing: 2,
  },
  headline: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: colors.text.secondary,
    lineHeight: 23,
  },
  headlineAccent: {
    fontFamily: 'DMSans_600SemiBold',
    color: colors.text.primary,
  },
  featureList: {
    gap: 8,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.bg.secondary,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.neutral.sand,
  },
  featureIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  featureLabel: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: colors.text.secondary,
    flex: 1,
    lineHeight: 19,
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  trustDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors.neutral.sand,
  },
  trustText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 11,
    color: colors.text.tertiary,
    letterSpacing: 0.3,
  },
  ctaWrap: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 8,
  },
  ctaBtn: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  ctaGrad: {
    paddingVertical: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  ctaText: {
    fontFamily: 'DMSans_600SemiBold',
    color: '#FFFFFF',
    fontSize: 16,
    letterSpacing: 0.3,
  },
  signInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  signInText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: colors.text.tertiary,
  },
  signInLink: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 14,
    color: colors.accent.primary,
  },
});
