// app/index.tsx - Splash screen
import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withDelay,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { useStore } from '../store/useStore';

export default function SplashScreen() {
  const router = useRouter();
  const { hasCompletedOnboarding } = useStore();
  
  const logoScale = useSharedValue(0.8);
  const logoOpacity = useSharedValue(0);
  const textOpacity = useSharedValue(0);
  
  const logoAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
    opacity: logoOpacity.value,
  }));
  
  const textAnimatedStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
  }));

  useEffect(() => {
    // Animate logo
    logoScale.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) });
    logoOpacity.value = withTiming(1, { duration: 600 });
    
    // Animate text with delay
    textOpacity.value = withDelay(400, withTiming(1, { duration: 400 }));
    
    // Navigate after animation
    const timer = setTimeout(() => {
      if (hasCompletedOnboarding) {
        router.replace('/(tabs)');
      } else {
        router.replace('/onboarding');
      }
    }, 2000);
    
    return () => clearTimeout(timer);
  }, [hasCompletedOnboarding]);

  return (
    <View style={styles.container}>
      {/* Background gradient orbs */}
      <View style={styles.orbContainer}>
        <LinearGradient
          colors={[colors.accent.primary, 'transparent']}
          style={[styles.orb, styles.orb1]}
        />
        <LinearGradient
          colors={[colors.metallic.gold, 'transparent']}
          style={[styles.orb, styles.orb2]}
        />
      </View>
      
      {/* Logo */}
      <Animated.View style={[styles.logoContainer, logoAnimatedStyle]}>
        <LinearGradient
          colors={[colors.accent.gradient1, colors.accent.gradient2]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.logoGradient}
        >
          <Text style={styles.logoText}>SB</Text>
        </LinearGradient>
      </Animated.View>
      
      {/* Brand name */}
      <Animated.View style={textAnimatedStyle}>
        <Text style={styles.brandName}>STYLE BRIDGE</Text>
        <Text style={styles.tagline}>Where cultures meet, style translates.</Text>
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
  orbContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  orb: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    opacity: 0.15,
  },
  orb1: {
    top: '20%',
    right: -50,
  },
  orb2: {
    bottom: '25%',
    left: -100,
  },
  logoContainer: {
    marginBottom: 24,
  },
  logoGradient: {
    width: 90,
    height: 90,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    ...typography.displayLarge,
    fontSize: 36,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  brandName: {
    ...typography.headlineMedium,
    color: colors.text.secondary,
    letterSpacing: 6,
    textAlign: 'center',
  },
  tagline: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
    marginTop: 8,
    textAlign: 'center',
  },
});
