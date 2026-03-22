// app/profile/style-profile.tsx - Personal style profile builder
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { ArrowLeft, Check, Sparkle, DressIcon, MinimalistIcon, FlowerIcon, CapIcon, RoseIcon, SparklesMultiIcon, RainbowIcon, BriefcaseIcon, type IconProps } from '../../icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { GlassCard, GlassButton, GlassChip } from '../../components/ui';
import { useStore } from '../../store/useStore';
import type { StyleProfile } from '../../store/useStore';
import { updateProfile } from '../../services/api';

const STYLE_ARCHETYPES: { id: string; label: string; Icon: React.ComponentType<IconProps>; desc: string }[] = [
  { id: 'classic', label: 'Classic', Icon: DressIcon, desc: 'Timeless, polished, investment pieces' },
  { id: 'minimalist', label: 'Minimalist', Icon: MinimalistIcon, desc: 'Clean lines, neutral palette, less is more' },
  { id: 'bohemian', label: 'Bohemian', Icon: FlowerIcon, desc: 'Free-spirited, earthy, layered textures' },
  { id: 'streetwear', label: 'Streetwear', Icon: CapIcon, desc: 'Urban, casual, logo-driven' },
  { id: 'romantic', label: 'Romantic', Icon: RoseIcon, desc: 'Soft, feminine, floral, delicate details' },
  { id: 'traditional', label: 'Traditional', Icon: SparklesMultiIcon, desc: 'Cultural roots, embroidery, heritage pieces' },
  { id: 'fusion', label: 'Fusion', Icon: RainbowIcon, desc: 'East-meets-West, cultural remix' },
  { id: 'power', label: 'Power Dresser', Icon: BriefcaseIcon, desc: 'Sharp tailoring, structured, commanding' },
];

const OCCASIONS = ['Daily Wear', 'Work/Office', 'Casual', 'Festive', 'Wedding Guest', 'Travel', 'Date Night'];
const BUDGETS = ['Under £30', '£30–£80', '£80–£150', '£150–£300', 'Luxury (£300+)'];
const BRANDS_PREFER = ['Khaadi', 'Sapphire', 'Gul Ahmed', 'Sana Safinaz', 'Maria B', 'Alkaram', 'Limelight', 'Outfitters', 'H&M', 'Zara', 'Mango'];

export default function StyleProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { styleProfile, setStyleProfile } = useStore();

  const existing = styleProfile;
  const [selectedArchetypes, setSelectedArchetypes] = useState<string[]>(existing?.style_archetypes ?? []);
  const [selectedOccasions, setSelectedOccasions] = useState<string[]>(existing?.occasions ?? []);
  const [selectedBudget, setSelectedBudget] = useState<string>(existing?.budget_range ?? '£30–£80');
  const [selectedBrands, setSelectedBrands] = useState<string[]>(existing?.preferred_brands ?? []);
  const [saved, setSaved] = useState(false);

  const toggleArchetype = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedArchetypes((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  };

  const toggleOccasion = (o: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedOccasions((prev) =>
      prev.includes(o) ? prev.filter((x) => x !== o) : [...prev, o]
    );
  };

  const toggleBrand = (b: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedBrands((prev) =>
      prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]
    );
  };

  const handleSave = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const profile: StyleProfile = {
      style_archetypes: selectedArchetypes,
      occasions: selectedOccasions,
      budget_range: selectedBudget,
      preferred_brands: selectedBrands,
    };
    setStyleProfile(profile);
    setSaved(true);
    // Persist to backend
    try {
      await updateProfile({ style_profile: profile } as any);
    } catch {}
    setTimeout(() => router.back(), 800);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Animated.View entering={FadeInDown.duration(320).easing(Easing.out(Easing.cubic))} style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.back(); }}>
          <ArrowLeft size={22} color={colors.text.primary} />
        </Pressable>
        <Text style={styles.title}>Style Profile</Text>
        <View style={styles.backBtn} />
      </Animated.View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Archetypes */}
        <Animated.View entering={FadeInDown.delay(80).duration(320).easing(Easing.out(Easing.cubic))}>
          <Text style={styles.sectionTitle}>Your Style Archetypes</Text>
          <Text style={styles.sectionSub}>Select all that resonate (pick up to 3)</Text>
          <View style={styles.archetypeGrid}>
            {STYLE_ARCHETYPES.map((a) => {
              const isSelected = selectedArchetypes.includes(a.id);
              return (
                <Pressable
                  key={a.id}
                  style={[styles.archetypeCard, isSelected && styles.archetypeCardSelected]}
                  onPress={() => toggleArchetype(a.id)}
                >
                  <a.Icon size={22} color={isSelected ? colors.accent.primary : colors.text.secondary} weight={isSelected ? 'fill' : 'regular'} />
                  <Text style={[styles.archetypeLabel, isSelected && styles.archetypeLabelSelected]}>{a.label}</Text>
                  <Text style={styles.archetypeDesc}>{a.desc}</Text>
                  {isSelected && (
                    <View style={styles.archetypeCheck}>
                      <Check size={12} color={colors.text.inverse} weight="bold" />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </Animated.View>

        {/* Occasions */}
        <Animated.View entering={FadeInDown.delay(120).duration(320).easing(Easing.out(Easing.cubic))}>
          <Text style={styles.sectionTitle}>Occasions You Dress For</Text>
          <View style={styles.chipRow}>
            {OCCASIONS.map((o) => (
              <GlassChip
                key={o}
                label={o}
                selected={selectedOccasions.includes(o)}
                onPress={() => toggleOccasion(o)}
              />
            ))}
          </View>
        </Animated.View>

        {/* Budget */}
        <Animated.View entering={FadeInDown.delay(160).duration(320).easing(Easing.out(Easing.cubic))}>
          <Text style={styles.sectionTitle}>Budget Per Item</Text>
          <View style={styles.chipRow}>
            {BUDGETS.map((b) => (
              <GlassChip
                key={b}
                label={b}
                selected={selectedBudget === b}
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSelectedBudget(b); }}
                variant="gold"
              />
            ))}
          </View>
        </Animated.View>

        {/* Preferred Brands */}
        <Animated.View entering={FadeInDown.delay(200).duration(320).easing(Easing.out(Easing.cubic))}>
          <Text style={styles.sectionTitle}>Preferred Brands</Text>
          <View style={styles.chipRow}>
            {BRANDS_PREFER.map((b) => (
              <GlassChip
                key={b}
                label={b}
                selected={selectedBrands.includes(b)}
                onPress={() => toggleBrand(b)}
                variant="teal"
              />
            ))}
          </View>
        </Animated.View>

        {/* Preview card */}
        {selectedArchetypes.length > 0 && (
          <Animated.View entering={FadeInUp.delay(100).duration(320).easing(Easing.out(Easing.cubic))}>
            <GlassCard style={styles.previewCard}>
              <Sparkle size={18} color={colors.accent.primary} weight="fill" />
              <View style={styles.previewContent}>
                <Text style={styles.previewTitle}>Your Style in a Word</Text>
                <Text style={styles.previewValue}>
                  {selectedArchetypes.slice(0, 2).map((id) => {
                    const a = STYLE_ARCHETYPES.find((x) => x.id === id);
                    return a?.label;
                  }).filter(Boolean).join(' × ')}
                </Text>
              </View>
            </GlassCard>
          </Animated.View>
        )}
      </ScrollView>

      {/* Save CTA */}
      <Animated.View
        entering={FadeInUp.delay(300).duration(320).easing(Easing.out(Easing.cubic))}
        style={[styles.cta, { paddingBottom: insets.bottom + 16 }]}
      >
        <GlassButton
          title={saved ? 'Saved!' : 'Save Profile'}
          onPress={handleSave}
          variant="primary"
          disabled={saved || selectedArchetypes.length === 0}
          icon={saved ? <Check size={18} color={colors.text.inverse} weight="bold" /> : <Sparkle size={18} color={colors.text.inverse} weight="fill" />}
        />
      </Animated.View>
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
  content: { paddingHorizontal: 20, paddingTop: 20, gap: 32 },
  sectionTitle: { ...typography.headlineMedium, color: colors.text.primary, marginBottom: 4 },
  sectionSub: { ...typography.bodySmall, color: colors.text.tertiary, marginBottom: 14 },
  archetypeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  archetypeCard: {
    width: '47%',
    backgroundColor: colors.bg.tertiary,
    borderRadius: radius.xl,
    padding: 14,
    gap: 4,
    borderWidth: 2,
    borderColor: 'transparent',
    position: 'relative',
  },
  archetypeCardSelected: {
    borderColor: colors.accent.primary,
    backgroundColor: colors.accent.muted,
  },
  archetypeEmoji: { marginBottom: 4 },
  archetypeLabel: { ...typography.headlineSmall, color: colors.text.secondary },
  archetypeLabelSelected: { color: colors.accent.primary },
  archetypeDesc: { ...typography.caption, color: colors.text.tertiary, lineHeight: 14 },
  archetypeCheck: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.accent.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  previewCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  previewContent: { flex: 1 },
  previewTitle: { ...typography.bodySmall, color: colors.text.tertiary },
  previewValue: { ...typography.headlineLarge, color: colors.accent.primary },
  cta: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.card.border },
});
