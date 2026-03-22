// app/profile/color-analysis.tsx - Personal colour analysis screen
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { ArrowLeft, Camera, Sparkle, SunHorizon, Moon, Leaf, FlowerIcon, MoonCrescentIcon, type IconProps } from '../../icons';
import { requestCameraPermission } from '../../services/imageUtils';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { GlassCard, GlassButton, ShimmerLoader } from '../../components/ui';
import { useStore } from '../../store/useStore';
import type { ColorProfile } from '../../store/useStore';
import { analyzeColorProfile } from '../../services/api';
import { useToast } from '../../components/ToastProvider';

const SEASON_CONFIG: Record<string, { Icon: React.ComponentType<IconProps>; desc: string; gradient: string }> = {
  Spring: { Icon: FlowerIcon, desc: 'Warm, light, and clear tones', gradient: '#FFD89B' },
  Summer: { Icon: SunHorizon, desc: 'Cool, muted, and soft tones', gradient: '#A8EDEA' },
  Autumn: { Icon: Leaf, desc: 'Warm, rich, and earthy tones', gradient: '#C9A96E' },
  Winter: { Icon: MoonCrescentIcon, desc: 'Cool, clear, and contrasting tones', gradient: '#A0C4FF' },
};

export default function ColorAnalysisScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colorProfile, setColorProfile } = useStore();
  const toast = useToast();

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<ColorProfile | null>(colorProfile || null);

  const pickPhoto = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) return;
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: 'images',
      quality: 0.8,
      base64: true,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!res.canceled && res.assets[0]) {
      setPhotoUri(res.assets[0].uri);
      analyzeColor(res.assets[0].base64 || '', res.assets[0].uri);
    }
  };

  const analyzeColor = async (base64: string, uri: string) => {
    setIsAnalyzing(true);
    setResult(null);
    try {
      const data = await analyzeColorProfile(base64);
      if (data.color_profile) {
        setResult(data.color_profile);
        setColorProfile(data.color_profile);
      } else throw new Error();
    } catch {
      // Demo fallback — inform user this is sample data
      toast.warning('Could not reach the AI server. Showing example results so you can see the feature.', 'Using Sample Results');
      const demo: ColorProfile = {
        undertone: 'warm',
        season: 'Autumn',
        best_colors: [
          { hex: '#B17457', name: 'Terracotta' },
          { hex: '#C9A96E', name: 'Warm Gold' },
          { hex: '#8B4513', name: 'Saddle Brown' },
          { hex: '#556B2F', name: 'Olive' },
          { hex: '#A0522D', name: 'Sienna' },
          { hex: '#D2691E', name: 'Chocolate' },
        ],
        avoid_colors: [
          { hex: '#FF69B4', name: 'Hot Pink' },
          { hex: '#00FFFF', name: 'Cyan' },
          { hex: '#7B68EE', name: 'Slate Blue' },
        ],
      };
      setResult(demo);
      setColorProfile(demo);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const season = result?.season;
  const seasonCfg = season ? SEASON_CONFIG[season] : null;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Animated.View entering={FadeInDown.duration(320).easing(Easing.out(Easing.cubic))} style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.back(); }}>
          <ArrowLeft size={22} color={colors.text.primary} />
        </Pressable>
        <Text style={styles.title}>Colour Analysis</Text>
        <View style={styles.backBtn} />
      </Animated.View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Intro card */}
        {!result && (
          <Animated.View entering={FadeInDown.delay(80).duration(320).easing(Easing.out(Easing.cubic))}>
            <GlassCard style={styles.introCard}>
              <Sparkle size={32} color={colors.accent.primary} weight="fill" />
              <Text style={styles.introTitle}>Discover Your Colour Season</Text>
              <Text style={styles.introText}>
                Take a selfie in natural light (no makeup, no filter). Our AI analyses your skin undertone, hair, and eye colour to determine your personal colour season.
              </Text>
              <GlassButton
                title="Take Selfie"
                onPress={pickPhoto}
                variant="primary"
                icon={<Camera size={18} color="#FFF" />}
              />
            </GlassCard>
          </Animated.View>
        )}

        {/* Photo preview */}
        {photoUri && (
          <Animated.View entering={FadeInUp.delay(50).duration(320).easing(Easing.out(Easing.cubic))} style={styles.photoRow}>
            <Image source={{ uri: photoUri }} style={styles.selfie} resizeMode="cover" />
            {isAnalyzing && (
              <View style={styles.analyzingOverlay}>
                <ActivityIndicator color={colors.accent.primary} />
                <Text style={styles.analyzingText}>Analysing...</Text>
              </View>
            )}
          </Animated.View>
        )}

        {/* Loading shimmer */}
        {isAnalyzing && (
          <Animated.View entering={FadeInUp.duration(320).easing(Easing.out(Easing.cubic))} style={styles.shimmerGroup}>
            <ShimmerLoader height={100} style={{ borderRadius: radius.xl, marginBottom: 12 }} />
            <ShimmerLoader height={60} style={{ borderRadius: radius.xl }} />
          </Animated.View>
        )}

        {/* Results */}
        {result && !isAnalyzing && (
          <Animated.View entering={FadeInUp.delay(100).duration(320).easing(Easing.out(Easing.cubic))} style={styles.results}>
            {/* Season card */}
            <GlassCard style={[styles.seasonCard, { borderColor: seasonCfg?.gradient + '60' }]}>
              <View style={[styles.seasonOrb, { backgroundColor: seasonCfg?.gradient + '30' }]}>
                {seasonCfg?.Icon && <seasonCfg.Icon size={28} color={seasonCfg.gradient} weight="fill" />}
              </View>
              <View style={styles.seasonInfo}>
                <Text style={styles.seasonTitle}>{result.season} Palette</Text>
                <Text style={styles.seasonDesc}>{seasonCfg?.desc}</Text>
                <View style={styles.undertoneRow}>
                  {result.undertone === 'warm' ? <SunHorizon size={14} color={colors.metallic.gold} weight="fill" /> :
                   result.undertone === 'cool' ? <Moon size={14} color='#4A7BC4' weight="fill" /> :
                   <Leaf size={14} color={colors.semantic.success} weight="fill" />}
                  <Text style={styles.undertoneText}>{result.undertone.charAt(0).toUpperCase() + result.undertone.slice(1)} undertone</Text>
                </View>
              </View>
            </GlassCard>

            {/* Best colours */}
            <Text style={styles.sectionLabel}>Your Best Colours</Text>
            <View style={styles.colorGrid}>
              {result.best_colors.map((c) => (
                <View key={c.hex} style={styles.colorSwatch}>
                  <View style={[styles.swatchDot, { backgroundColor: c.hex }]} />
                  <Text style={styles.colorName}>{c.name}</Text>
                </View>
              ))}
            </View>

            {/* Avoid colours */}
            <Text style={styles.sectionLabel}>Avoid These Tones</Text>
            <View style={styles.colorGrid}>
              {result.avoid_colors.map((c) => (
                <View key={c.hex} style={styles.colorSwatch}>
                  <View style={[styles.swatchDot, styles.swatchAvoid, { backgroundColor: c.hex }]} />
                  <Text style={[styles.colorName, styles.avoidText]}>{c.name}</Text>
                </View>
              ))}
            </View>

            {/* Retake */}
            <GlassButton
              title="Retake Analysis"
              onPress={pickPhoto}
              variant="ghost"
              icon={<Camera size={16} color={colors.text.secondary} />}
              style={styles.retakeBtn}
            />
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.primary },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.card.border,
  },
  backBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  title: { ...typography.headlineMedium, color: colors.text.primary },
  content: { paddingHorizontal: 20, paddingTop: 20, gap: 24 },
  introCard: { alignItems: 'center', gap: 14, paddingVertical: 28 },
  introTitle: { ...typography.headlineLarge, color: colors.text.primary, textAlign: 'center' },
  introText: { ...typography.bodyMedium, color: colors.text.secondary, textAlign: 'center', lineHeight: 22 },
  photoRow: { alignItems: 'center', position: 'relative' },
  selfie: { width: 160, height: 160, borderRadius: 80 },
  analyzingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderRadius: 80,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  analyzingText: { ...typography.bodySmall, color: colors.text.secondary },
  shimmerGroup: { gap: 12 },
  results: { gap: 20 },
  seasonCard: { flexDirection: 'row', gap: 16, alignItems: 'center', borderWidth: 1.5 },
  seasonOrb: { width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center' },
  seasonIcon: { },
  seasonInfo: { flex: 1, gap: 4 },
  seasonTitle: { ...typography.headlineMedium, color: colors.text.primary },
  seasonDesc: { ...typography.bodySmall, color: colors.text.secondary },
  undertoneRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  undertoneText: { ...typography.bodySmall, color: colors.text.tertiary },
  sectionLabel: { ...typography.labelLarge, color: colors.text.tertiary },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  colorSwatch: { alignItems: 'center', gap: 6 },
  swatchDot: { width: 44, height: 44, borderRadius: 22 },
  swatchAvoid: { opacity: 0.5 },
  colorName: { ...typography.caption, color: colors.text.secondary },
  avoidText: { color: colors.text.tertiary, textDecorationLine: 'line-through' },
  retakeBtn: { marginTop: 8 },
});
