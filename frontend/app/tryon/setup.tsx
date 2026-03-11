// app/tryon/setup.tsx - Virtual try-on multi-step setup
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp, SlideInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight, Camera, Image as ImageIcon, Person, Ruler, Check } from 'phosphor-react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { GlassCard, GlassButton, GlassChip } from '../../components/ui';

const BODY_TYPES = [
  { id: 'petite', label: 'Petite', icon: '🌸' },
  { id: 'slim', label: 'Slim', icon: '🌿' },
  { id: 'athletic', label: 'Athletic', icon: '⚡' },
  { id: 'average', label: 'Average', icon: '✨' },
  { id: 'curvy', label: 'Curvy', icon: '🌺' },
  { id: 'plus', label: 'Plus', icon: '🌸' },
];

const SKIN_TONES = [
  { id: 'fair', label: 'Fair', hex: '#F5D5B8' },
  { id: 'light', label: 'Light', hex: '#E8B89A' },
  { id: 'medium', label: 'Medium', hex: '#C68642' },
  { id: 'tan', label: 'Tan', hex: '#8D5524' },
  { id: 'deep', label: 'Deep', hex: '#4A2E1A' },
];

type Step = 'photo' | 'body' | 'confirm';

export default function TryOnSetupScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [step, setStep] = useState<Step>('photo');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [bodyType, setBodyType] = useState<string>('average');
  const [skinTone, setSkinTone] = useState<string>('medium');

  const STEPS: Step[] = ['photo', 'body', 'confirm'];
  const stepIndex = STEPS.indexOf(step);

  const pickPhoto = async (source: 'camera' | 'library') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const result = source === 'camera'
      ? await ImagePicker.launchCameraAsync({ mediaTypes: 'images', quality: 0.9, allowsEditing: true, aspect: [3, 4] })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', quality: 0.9, allowsEditing: true, aspect: [3, 4] });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const goNext = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const next = STEPS[stepIndex + 1];
    if (next) setStep(next);
    else {
      // Navigate to the try-on screen with setup params
      router.push({
        pathname: '/tryon',
        params: { photoUri, bodyType, skinTone },
      });
    }
  };

  const goBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (stepIndex === 0) router.back();
    else setStep(STEPS[stepIndex - 1]);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.iconBtn} onPress={goBack}>
          <ArrowLeft size={22} color={colors.text.primary} />
        </Pressable>
        <View style={styles.stepIndicator}>
          {STEPS.map((s, i) => (
            <View
              key={s}
              style={[
                styles.stepDot,
                i <= stepIndex && styles.stepDotActive,
                i < stepIndex && styles.stepDotDone,
              ]}
            >
              {i < stepIndex && <Check size={10} color="#FFF" weight="bold" />}
            </View>
          ))}
        </View>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Step: Photo */}
        {step === 'photo' && (
          <Animated.View entering={SlideInRight.springify()} style={styles.stepContent}>
            <Animated.View entering={FadeInDown.delay(80).springify()}>
              <Text style={styles.stepTitle}>Your Photo</Text>
              <Text style={styles.stepSubtitle}>
                Take a full-body photo or choose one from your library. Stand against a plain background for best results.
              </Text>
            </Animated.View>

            {photoUri ? (
              <Animated.View entering={FadeInUp.delay(100).springify()} style={styles.previewContainer}>
                <Image source={{ uri: photoUri }} style={styles.previewImage} resizeMode="cover" />
                <Pressable style={styles.retakeBtn} onPress={() => setPhotoUri(null)}>
                  <Text style={styles.retakeText}>Retake</Text>
                </Pressable>
              </Animated.View>
            ) : (
              <Animated.View entering={FadeInUp.delay(100).springify()} style={styles.photoOptions}>
                <GlassCard style={styles.photoOption} onPress={() => pickPhoto('camera')}>
                  <Camera size={36} color={colors.accent.primary} weight="duotone" />
                  <Text style={styles.photoOptionLabel}>Camera</Text>
                  <Text style={styles.photoOptionHint}>Take a photo now</Text>
                </GlassCard>
                <GlassCard style={styles.photoOption} onPress={() => pickPhoto('library')}>
                  <ImageIcon size={36} color={colors.accent.primary} weight="duotone" />
                  <Text style={styles.photoOptionLabel}>Library</Text>
                  <Text style={styles.photoOptionHint}>Choose existing</Text>
                </GlassCard>
              </Animated.View>
            )}

            <Animated.View entering={FadeInUp.delay(200).springify()} style={styles.tipCard}>
              <Text style={styles.tipTitle}>📸 Tips for best results</Text>
              <Text style={styles.tipText}>• Wear fitted clothing so the AI can read your silhouette</Text>
              <Text style={styles.tipText}>• Stand straight with arms slightly away from body</Text>
              <Text style={styles.tipText}>• Good lighting — natural is ideal</Text>
            </Animated.View>
          </Animated.View>
        )}

        {/* Step: Body */}
        {step === 'body' && (
          <Animated.View entering={SlideInRight.springify()} style={styles.stepContent}>
            <Animated.View entering={FadeInDown.delay(80).springify()}>
              <Text style={styles.stepTitle}>Your Body Type</Text>
              <Text style={styles.stepSubtitle}>
                This helps the AI suggest better-fitting silhouettes and proportions.
              </Text>
            </Animated.View>

            <Animated.View entering={FadeInUp.delay(100).springify()} style={styles.bodyGrid}>
              {BODY_TYPES.map((bt) => (
                <Pressable
                  key={bt.id}
                  style={[styles.bodyCard, bodyType === bt.id && styles.bodyCardSelected]}
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setBodyType(bt.id); }}
                >
                  <Text style={styles.bodyIcon}>{bt.icon}</Text>
                  <Text style={[styles.bodyLabel, bodyType === bt.id && styles.bodyLabelSelected]}>{bt.label}</Text>
                </Pressable>
              ))}
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(150).springify()}>
              <Text style={styles.sectionLabel}>Skin Tone</Text>
              <View style={styles.skinRow}>
                {SKIN_TONES.map((st) => (
                  <Pressable
                    key={st.id}
                    style={[styles.skinDot, { backgroundColor: st.hex }, skinTone === st.id && styles.skinDotSelected]}
                    onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSkinTone(st.id); }}
                  />
                ))}
              </View>
            </Animated.View>
          </Animated.View>
        )}

        {/* Step: Confirm */}
        {step === 'confirm' && (
          <Animated.View entering={SlideInRight.springify()} style={styles.stepContent}>
            <Animated.View entering={FadeInDown.delay(80).springify()}>
              <Text style={styles.stepTitle}>Ready to Try On</Text>
              <Text style={styles.stepSubtitle}>
                Confirm your setup, then pick an outfit to see how it looks on you.
              </Text>
            </Animated.View>

            <Animated.View entering={FadeInUp.delay(100).springify()}>
              <GlassCard style={styles.confirmCard}>
                {photoUri && (
                  <Image source={{ uri: photoUri }} style={styles.confirmThumb} resizeMode="cover" />
                )}
                <View style={styles.confirmInfo}>
                  <View style={styles.confirmRow}>
                    <Person size={16} color={colors.text.tertiary} />
                    <Text style={styles.confirmText}>{BODY_TYPES.find((b) => b.id === bodyType)?.label} build</Text>
                  </View>
                  <View style={styles.confirmRow}>
                    <View style={[styles.skinIndicator, { backgroundColor: SKIN_TONES.find((s) => s.id === skinTone)?.hex }]} />
                    <Text style={styles.confirmText}>{SKIN_TONES.find((s) => s.id === skinTone)?.label} skin tone</Text>
                  </View>
                </View>
              </GlassCard>
            </Animated.View>
          </Animated.View>
        )}
      </ScrollView>

      {/* CTA */}
      <Animated.View
        entering={FadeInUp.delay(300).springify()}
        style={[styles.cta, { paddingBottom: insets.bottom + 16 }]}
      >
        <GlassButton
          title={step === 'confirm' ? 'Start Try-On' : 'Continue'}
          onPress={goNext}
          disabled={step === 'photo' && !photoUri}
          variant="primary"
          icon={step === 'confirm'
            ? <Check size={18} color="#FFF" weight="bold" />
            : <ArrowRight size={18} color="#FFF" />}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.primary },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  iconBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  stepIndicator: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.bg.tertiary,
    borderWidth: 1.5,
    borderColor: colors.neutral.sand,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepDotActive: { borderColor: colors.accent.primary, backgroundColor: colors.accent.muted },
  stepDotDone: { backgroundColor: colors.accent.primary, borderColor: colors.accent.primary },
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 24 },
  stepContent: { gap: 24 },
  stepTitle: { ...typography.displaySmall, color: colors.text.primary, marginBottom: 8 },
  stepSubtitle: { ...typography.bodyMedium, color: colors.text.secondary, lineHeight: 22 },
  previewContainer: { alignItems: 'center', gap: 12 },
  previewImage: { width: 220, height: 293, borderRadius: radius.xl },
  retakeBtn: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.glass.border,
  },
  retakeText: { ...typography.labelLarge, color: colors.text.secondary },
  photoOptions: { flexDirection: 'row', gap: 12 },
  photoOption: { flex: 1, alignItems: 'center', paddingVertical: 28, gap: 8 },
  photoOptionLabel: { ...typography.headlineSmall, color: colors.text.primary },
  photoOptionHint: { ...typography.bodySmall, color: colors.text.tertiary },
  tipCard: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.xl,
    padding: 16,
    gap: 6,
  },
  tipTitle: { ...typography.headlineSmall, color: colors.text.primary, marginBottom: 4 },
  tipText: { ...typography.bodySmall, color: colors.text.secondary },
  bodyGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  bodyCard: {
    width: '30%',
    paddingVertical: 16,
    borderRadius: radius.xl,
    backgroundColor: colors.bg.tertiary,
    alignItems: 'center',
    gap: 6,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  bodyCardSelected: { borderColor: colors.accent.primary, backgroundColor: colors.accent.muted },
  bodyIcon: { fontSize: 24 },
  bodyLabel: { ...typography.bodySmall, color: colors.text.secondary, fontWeight: '500' },
  bodyLabelSelected: { color: colors.accent.primary, fontWeight: '700' },
  sectionLabel: { ...typography.labelLarge, color: colors.text.tertiary, marginBottom: 12 },
  skinRow: { flexDirection: 'row', gap: 12 },
  skinDot: { width: 40, height: 40, borderRadius: 20 },
  skinDotSelected: { borderWidth: 3, borderColor: colors.accent.primary },
  confirmCard: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  confirmThumb: { width: 80, height: 107, borderRadius: radius.lg },
  confirmInfo: { flex: 1, gap: 10 },
  confirmRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  confirmText: { ...typography.bodyMedium, color: colors.text.primary },
  skinIndicator: { width: 16, height: 16, borderRadius: 8 },
  cta: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.card.border },
});
