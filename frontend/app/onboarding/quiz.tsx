// app/onboarding/quiz.tsx — 4-step style quiz
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Pressable, ScrollView,
} from 'react-native';
import Animated, { FadeInRight, FadeOutLeft } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import {
  Check,
  WomanIcon, ManIcon, ChildIcon, AllGenderIcon,
  CoffeeIcon, BriefcaseIcon, MoonCrescentIcon, LotusIcon, RingIcon, RoseIcon, PartyIcon, SparklesMultiIcon, PlaneIcon,
  DressIcon, KurtaIcon, FlowerIcon, CapIcon, MinimalistIcon, RainbowIcon,
  RupeeIcon,
} from '../../icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { setOnboardingQuiz } from '../../services/storage';
import { useStore } from '../../store/useStore';
import { updateProfile, saveUserPreferences } from '../../services/api';
import { track } from '../../services/analytics';

const OCCASIONS = [
  { label: 'Casual Daily', icon: CoffeeIcon },
  { label: 'Work / Office', icon: BriefcaseIcon },
  { label: 'Festive / Eid', icon: MoonCrescentIcon },
  { label: 'Mehndi', icon: LotusIcon },
  { label: 'Baraat', icon: RingIcon },
  { label: 'Valima', icon: RoseIcon },
  { label: 'Wedding Guest', icon: PartyIcon },
  { label: 'Date Night', icon: SparklesMultiIcon },
  { label: 'Travel', icon: PlaneIcon },
];

const AESTHETICS = [
  { label: 'Western', icon: DressIcon },
  { label: 'South Asian', icon: KurtaIcon },
  { label: 'Fusion', icon: FlowerIcon },
  { label: 'Streetwear', icon: CapIcon },
  { label: 'Minimalist', icon: MinimalistIcon },
  { label: 'Maximalist', icon: RainbowIcon },
];

const BUDGETS = [
  { label: 'Budget', sub: 'Under Rs. 5,000', color: '#6B9080', icon: RupeeIcon },
  { label: 'Mid-range', sub: 'Rs. 5,000 – 20,000', color: '#B17457', icon: RupeeIcon },
  { label: 'Premium', sub: 'Rs. 20,000+', color: '#C9A96E', icon: RupeeIcon },
];

const GENDERS = [
  { label: 'Women', icon: WomanIcon },
  { label: 'Men', icon: ManIcon },
  { label: 'Kids', icon: ChildIcon },
  { label: 'All', icon: AllGenderIcon },
];

const STEPS = ['Your Style', 'Occasions', 'Aesthetic', 'Budget'];

export default function QuizScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setUserProfile, setSelectedGender } = useStore();
  const [step, setStep] = useState(0);
  const [gender, setGender] = useState('');
  const [occasions, setOccasions] = useState<string[]>([]);
  const [aesthetics, setAesthetics] = useState<string[]>([]);
  const [budget, setBudget] = useState('');

  const toggleItem = (
    list: string[], setList: (v: string[]) => void, item: string,
  ) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setList(list.includes(item) ? list.filter(i => i !== item) : [...list, item]);
  };

  const canAdvance = () => {
    if (step === 0) return gender !== '';
    if (step === 1) return occasions.length > 0;
    if (step === 2) return aesthetics.length > 0;
    return budget !== '';
  };

  const handleNext = async () => {
    if (step < 3) { setStep(step + 1); return; }
    const quiz = { occasions, aesthetics, budget, gender };
    setOnboardingQuiz(quiz);
    setSelectedGender(gender);
    track('quiz_completed', { gender, budget, occasions_count: occasions.length, aesthetics_count: aesthetics.length });
    setUserProfile({
      name: 'Style Explorer',
      memberSince: new Date().toISOString(),
      stylePreferences: [...aesthetics, ...occasions],
      savedTranslations: [],
    });
    // Sync quiz data to backend (fire-and-forget — user may not be authed yet)
    try {
      await Promise.allSettled([
        updateProfile({ style_preferences: [...aesthetics, ...occasions] } as any),
        saveUserPreferences({ gender, occasions, aesthetics, budget }),
      ]);
    } catch {}
    router.push('/onboarding/auth-choice');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => step > 0 ? setStep(step - 1) : router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </Pressable>
        <View style={styles.progressBar}>
          {STEPS.map((_, i) => (
            <View
              key={i}
              style={[styles.progressSegment, i <= step && styles.progressActive]}
            />
          ))}
        </View>
        <Text style={styles.stepLabel}>{step + 1}/{STEPS.length}</Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View key={step} entering={FadeInRight.duration(250)}>
          <Text style={styles.stepTitle}>{STEPS[step]}</Text>
          <Text style={styles.stepSub}>
            {step === 0 && 'Who are you shopping for?'}
            {step === 1 && 'Where will you mostly wear your outfits?'}
            {step === 2 && 'Which styles speak to you? Pick all that apply.'}
            {step === 3 && 'What\'s your typical outfit budget?'}
          </Text>

          {step === 0 && (
            <View style={styles.genderGrid}>
              {GENDERS.map(g => (
                <Pressable
                  key={g.label}
                  style={[styles.genderCard, gender === g.label && styles.genderCardActive]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    setGender(g.label);
                    track('gender_selected', { gender: g.label });
                  }}
                >
                  <g.icon size={36} color={gender === g.label ? colors.accent.primary : colors.text.secondary} />
                  <Text style={[styles.genderLabel, gender === g.label && styles.genderLabelActive]}>
                    {g.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}

          {step === 1 && (
            <View style={styles.grid}>
              {OCCASIONS.map(o => (
                <Pressable
                  key={o.label}
                  style={[styles.chip, occasions.includes(o.label) && styles.chipActive]}
                  onPress={() => toggleItem(occasions, setOccasions, o.label)}
                >
                  <o.icon size={18} color={occasions.includes(o.label) ? colors.accent.primary : colors.text.secondary} />
                  <Text style={[styles.chipLabel, occasions.includes(o.label) && styles.chipLabelActive]}>
                    {o.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}

          {step === 2 && (
            <View style={styles.grid}>
              {AESTHETICS.map(a => (
                <Pressable
                  key={a.label}
                  style={[styles.chip, aesthetics.includes(a.label) && styles.chipActive]}
                  onPress={() => toggleItem(aesthetics, setAesthetics, a.label)}
                >
                  <a.icon size={18} color={aesthetics.includes(a.label) ? colors.accent.primary : colors.text.secondary} />
                  <Text style={[styles.chipLabel, aesthetics.includes(a.label) && styles.chipLabelActive]}>
                    {a.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}

          {step === 3 && (
            <View style={styles.budgetList}>
              {BUDGETS.map(b => (
                <Pressable
                  key={b.label}
                  style={[
                    styles.budgetCard,
                    budget === b.label && { borderColor: b.color, borderWidth: 2 },
                  ]}
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setBudget(b.label); }}
                >
                  <View style={[styles.budgetIconWrap, { backgroundColor: b.color + '22' }]}>
                    <b.icon size={20} color={b.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.budgetLabel}>{b.label}</Text>
                    <Text style={styles.budgetSub}>{b.sub}</Text>
                  </View>
                  {budget === b.label && (
                    <View style={[styles.budgetCheck, { backgroundColor: b.color }]}>
                      <Check size={13} color={colors.text.inverse} weight="bold" />
                    </View>
                  )}
                </Pressable>
              ))}
            </View>
          )}
        </Animated.View>
      </ScrollView>

      {/* CTA */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 24 }]}>
        <Pressable
          style={[styles.nextBtn, !canAdvance() && styles.nextBtnDisabled]}
          onPress={handleNext}
          disabled={!canAdvance()}
        >
          <LinearGradient
            colors={canAdvance()
              ? [colors.accent.gradient1, colors.accent.gradient2]
              : ['#C9C3B5', '#B0ADAA']}
            style={styles.nextGrad}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.nextText}>
              {step < 3 ? 'Continue' : 'See My Style'}
            </Text>
          </LinearGradient>
        </Pressable>
        <Pressable onPress={() => router.push('/onboarding/auth-choice')} style={styles.skipBtn}>
          <Text style={styles.skipText}>Skip quiz</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.primary },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    gap: 12,
  },
  backBtn: { padding: 4 },
  backText: { fontSize: 22, color: colors.text.primary },
  progressBar: { flex: 1, flexDirection: 'row', gap: 6 },
  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.neutral.sand,
  },
  progressActive: { backgroundColor: colors.accent.primary },
  stepLabel: { ...typography.labelSmall, color: colors.text.tertiary },
  genderGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'center',
    marginTop: 8,
  },
  genderCard: {
    width: '44%',
    paddingVertical: 24,
    paddingHorizontal: 16,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.neutral.sand,
    backgroundColor: colors.bg.secondary,
    alignItems: 'center',
    gap: 10,
  },
  genderCardActive: {
    borderColor: colors.accent.primary,
    backgroundColor: colors.accent.muted,
  },
  genderLabel: {
    ...typography.headlineSmall,
    color: colors.text.secondary,
  },
  genderLabelActive: { color: colors.accent.primary },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  stepTitle: {
    ...typography.displaySmall,
    color: colors.text.primary,
    marginBottom: 8,
    marginTop: 4,
  },
  stepSub: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    marginBottom: 28,
    lineHeight: 22,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.neutral.sand,
    backgroundColor: colors.bg.secondary,
  },
  chipActive: {
    borderColor: colors.accent.primary,
    backgroundColor: colors.accent.muted,
  },
  chipLabel: {
    ...typography.labelMedium,
    color: colors.text.secondary,
  },
  chipLabelActive: { color: colors.accent.primary },
  budgetList: { gap: 12 },
  budgetCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 20,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.card.border,
    backgroundColor: colors.bg.secondary,
  },
  budgetIconWrap: { width: 36, height: 36, borderRadius: 18, alignItems: 'center' as const, justifyContent: 'center' as const },
  budgetLabel: { ...typography.headlineSmall, color: colors.text.primary },
  budgetSub: { ...typography.bodySmall, color: colors.text.tertiary, marginTop: 2 },
  budgetCheck: {
    width: 24, height: 24, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  footer: { paddingHorizontal: 20, gap: 12 },
  nextBtn: { borderRadius: 16, overflow: 'hidden' },
  nextBtnDisabled: { opacity: 0.6 },
  nextGrad: { paddingVertical: 18, alignItems: 'center', borderRadius: 16 },
  nextText: { ...typography.labelLarge, color: colors.text.inverse, fontSize: 16 },
  skipBtn: { alignItems: 'center', paddingVertical: 6 },
  skipText: { ...typography.bodyMedium, color: colors.text.tertiary },
});
