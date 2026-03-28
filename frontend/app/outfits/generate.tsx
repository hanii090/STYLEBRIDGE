// app/outfits/generate.tsx - Outfit generation screen
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Sparkle, Shuffle, CalendarBlank } from '../../icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { GlassCard, GlassButton, GlassChip, ShimmerLoader } from '../../components/ui';
import { OutfitScoreRing } from '../../components/outfits/OutfitScoreRing';
import { ProductCard } from '../../components/translate/ProductCard';
import { useStore } from '../../store/useStore';
import type { GeneratedOutfit } from '../../store/useStore';
import { generateOutfit } from '../../services/api';

const OCCASIONS = ['Casual', 'Work', 'Festive', 'Wedding', 'Date Night', 'Travel'];
const MOODS = ['Classic', 'Trendy', 'Minimal', 'Bold', 'Romantic', 'Edgy'];

export default function GenerateOutfitScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { anchorId } = useLocalSearchParams<{ anchorId?: string }>();
  const { wardrobeItems, addGeneratedOutfit } = useStore();

  const [selectedOccasion, setSelectedOccasion] = useState('Casual');
  const [selectedMood, setSelectedMood] = useState('Classic');
  const [isGenerating, setIsGenerating] = useState(false);
  const [outfit, setOutfit] = useState<GeneratedOutfit | null>(null);
  const [error, setError] = useState<string | null>(null);

  // If anchor item passed, auto-trigger on mount
  useEffect(() => {
    if (anchorId) {
      handleGenerate();
    }
  }, [anchorId]);

  const handleGenerate = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsGenerating(true);
    setOutfit(null);
    setError(null);

    try {
      const anchorItem = anchorId ? wardrobeItems.find((i) => i.id === anchorId) : undefined;
      const data = await generateOutfit({
        occasion: selectedOccasion,
        mood: selectedMood,
        anchor_item: anchorItem ? {
          category: anchorItem.category,
          color: anchorItem.primary_color || anchorItem.color,
          pattern: anchorItem.pattern,
          formality: anchorItem.formality,
        } : undefined,
        wardrobe_summary: wardrobeItems.slice(0, 20).map((i) => ({
          category: i.category,
          color: i.primary_color || i.color,
          brand: i.brand,
        })),
      });
      if (data.outfit) {
        setOutfit(data.outfit);
        addGeneratedOutfit(data.outfit);
      } else {
        throw new Error('No outfit returned');
      }
    } catch (err: any) {
      setError(err?.message || 'Could not generate outfit. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <Animated.View entering={FadeInDown.duration(320).easing(Easing.out(Easing.cubic))} style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.back(); }}>
          <ArrowLeft size={22} color={colors.text.primary} />
        </Pressable>
        <Text style={styles.title}>Generate Outfit</Text>
        <View style={styles.backBtn} />
      </Animated.View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Occasion */}
        <Animated.View entering={FadeInDown.delay(80).duration(300).easing(Easing.out(Easing.cubic))}>
          <Text style={styles.sectionLabel}>Occasion</Text>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
            data={OCCASIONS}
            keyExtractor={(item) => item}
            renderItem={({ item: o }) => (
              <GlassChip
                label={o}
                selected={selectedOccasion === o}
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSelectedOccasion(o); }}
                icon={o === 'Festive' || o === 'Wedding' ? <CalendarBlank size={13} color={selectedOccasion === o ? colors.text.inverse : colors.text.tertiary} /> : undefined}
              />
            )}
          />
        </Animated.View>

        {/* Mood */}
        <Animated.View entering={FadeInDown.delay(120).duration(300).easing(Easing.out(Easing.cubic))}>
          <Text style={styles.sectionLabel}>Mood</Text>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
            data={MOODS}
            keyExtractor={(item) => item}
            renderItem={({ item: m }) => (
              <GlassChip
                label={m}
                selected={selectedMood === m}
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSelectedMood(m); }}
              />
            )}
          />
        </Animated.View>

        {/* Generate button */}
        <Animated.View entering={FadeInDown.delay(160).duration(300).easing(Easing.out(Easing.cubic))} style={styles.generateRow}>
          <GlassButton
            title={isGenerating ? 'Creating your look...' : 'Generate Outfit'}
            onPress={handleGenerate}
            disabled={isGenerating}
            variant="primary"
            icon={isGenerating
              ? <ActivityIndicator size="small" color={colors.text.inverse} />
              : <Sparkle size={18} color={colors.text.inverse} weight="fill" />}
          />
          {outfit && (
            <Pressable
              style={styles.shuffleBtn}
              onPress={handleGenerate}
            >
              <Shuffle size={20} color={colors.text.secondary} />
            </Pressable>
          )}
        </Animated.View>

        {/* Loading shimmer */}
        {isGenerating && (
          <Animated.View entering={FadeInUp.duration(260)} style={styles.shimmerGroup}>
            <ShimmerLoader height={120} style={{ borderRadius: radius.xl, marginBottom: 12 }} />
            <ShimmerLoader height={120} style={{ borderRadius: radius.xl, marginBottom: 12 }} />
            <ShimmerLoader height={60} style={{ borderRadius: radius.lg }} />
          </Animated.View>
        )}

        {/* Result */}
        {outfit && !isGenerating && (
          <Animated.View entering={FadeInUp.delay(100).duration(320).easing(Easing.out(Easing.cubic))} style={styles.resultSection}>
            {/* Score + notes */}
            <GlassCard style={styles.scoreCard}>
              <OutfitScoreRing score={outfit.score} size={72} />
              <View style={styles.scoreInfo}>
                <Text style={styles.scoreTitle}>{selectedMood} {selectedOccasion} Look</Text>
                <Text style={styles.styleNotes}>{outfit.style_notes}</Text>
              </View>
            </GlassCard>

            {/* Product matches */}
            {outfit.products && outfit.products.length > 0 && (
              <>
                <Text style={styles.sectionLabel}>Shop This Look</Text>
                {outfit.products.map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} />
                ))}
              </>
            )}
          </Animated.View>
        )}

        {error && (
          <Animated.View entering={FadeInUp.duration(260)} style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <GlassButton title="Try Again" onPress={handleGenerate} variant="ghost" />
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.card.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    ...typography.headlineMedium,
    color: colors.text.primary,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    gap: 20,
  },
  sectionLabel: {
    ...typography.labelLarge,
    color: colors.text.tertiary,
    marginBottom: 10,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
  },
  generateRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  shuffleBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: colors.glass.border,
    backgroundColor: colors.glass.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shimmerGroup: {
    marginTop: 4,
  },
  resultSection: {
    gap: 16,
  },
  scoreCard: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'flex-start',
  },
  scoreInfo: {
    flex: 1,
    gap: 6,
  },
  scoreTitle: {
    ...typography.headlineMedium,
    color: colors.text.primary,
  },
  styleNotes: {
    ...typography.bodySmall,
    color: colors.text.secondary,
    lineHeight: 18,
  },
  errorBox: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 24,
  },
  errorText: {
    ...typography.bodyMedium,
    color: colors.semantic.error,
    textAlign: 'center',
  },
});
