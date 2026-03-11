// app/tryon/result.tsx - Try-on result modal with warm design
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  Alert,
  Share,
} from 'react-native';
import Animated, { FadeIn, FadeInUp, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { openShopUrl } from '../../services/api';
import {
  X,
  ShoppingBag,
  Heart,
  ArrowsClockwise,
  Check,
  Warning,
} from '../../icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { Card, Button } from '../../components/ui';
import { useStore } from '../../store/useStore';

export default function TryOnResultScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { tryOnResult, tryOnOutfit, setTryOnResult, setUserPhoto, tryOnAssessment } = useStore();
  const [isSaving, setIsSaving] = useState(false);

  const hasResult = !!(tryOnResult && tryOnResult.length > 0);

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTryOnResult(null);
    setUserPhoto(null);
    router.back();
  };

  const handleShopLook = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const shopUrl = tryOnOutfit?.translatedItems?.[0]?.shopUrl;
    openShopUrl(shopUrl);
  };

  const handleSave = async () => {
    if (!hasResult) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsSaving(true);
    try {
      await Share.share({
        message: 'Check out my virtual try-on from StyleBridge!',
        url: `data:image/jpeg;base64,${tryOnResult}`,
      });
    } catch (err) {
      console.error('[result] share error:', err);
      Alert.alert('Could not share image. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTryAnother = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setTryOnResult(null);
    router.back();
  };

  return (
    <View style={styles.container}>
      {/* Close button */}
      <Pressable
        style={[styles.closeButton, { top: insets.top + 16 }]}
        onPress={handleClose}
      >
        <X size={24} color={colors.text.primary} weight="bold" />
      </Pressable>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 60, paddingBottom: insets.bottom + 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Result image */}
        <Animated.View entering={FadeIn.delay(100).duration(320).easing(Easing.out(Easing.cubic))} style={styles.imageContainer}>
          {hasResult ? (
            <Image
              source={{ uri: `data:image/jpeg;base64,${tryOnResult}` }}
              style={styles.resultImage}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.resultImage, styles.placeholderImage]}>
              <Warning size={48} color={colors.text.tertiary} weight="thin" />
              <Text style={styles.placeholderText}>Try-on generation failed</Text>
              <Text style={styles.placeholderSub}>AI image generation may be unavailable.</Text>
              <Text style={styles.placeholderSub}>Try again with a clearer full-body photo.</Text>
            </View>
          )}
          {hasResult && <View style={styles.imageBorder} />}
        </Animated.View>

        {/* Match assessment — only shown when we have a real result */}
        {hasResult && (
          <Animated.View entering={FadeInUp.delay(200).duration(320).easing(Easing.out(Easing.cubic))}>
            <Card variant="elevated" style={styles.assessmentCard}>
              <View style={styles.assessmentHeader}>
                <View style={styles.matchBadge}>
                  <Check size={16} color="#FFF" weight="bold" />
                </View>
                <Text style={styles.assessmentTitle}>Great match!</Text>
              </View>
              <Text style={styles.assessmentText}>
                {(tryOnAssessment as string | undefined) ||
                  'This outfit complements your style beautifully. The colors and silhouette work well with your look.'}
              </Text>
            </Card>
          </Animated.View>
        )}

        {/* Outfit items */}
        {tryOnOutfit && (
          <Animated.View entering={FadeInUp.delay(300).duration(320).easing(Easing.out(Easing.cubic))}>
            <Text style={styles.sectionTitle}>In This Look</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.itemsScroll}
            >
              {tryOnOutfit.translatedItems.map((item: any) => (
                <Pressable key={item.id} style={styles.itemCard}>
                  {item.imageUrl ? (
                    <Image
                      source={{ uri: item.imageUrl }}
                      style={styles.itemThumb}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={[styles.itemThumb, styles.itemThumbPlaceholder, { backgroundColor: item.color + '28' }]}>
                      <Text style={[styles.itemInitial, { color: item.color }]}>
                        {(item.brand || item.name || 'S').charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  )}
                  <Text style={styles.itemName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.itemBrand} numberOfLines={1}>
                    {item.brand}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </Animated.View>
        )}

        {/* Action buttons */}
        <Animated.View entering={FadeInUp.delay(400).duration(320).easing(Easing.out(Easing.cubic))} style={styles.actions}>
          {hasResult && (
            <Button
              title="Shop This Look"
              onPress={handleShopLook}
              icon={<ShoppingBag size={18} color={colors.text.inverse} />}
              fullWidth
            />
          )}
          <View style={styles.secondaryActions}>
            {hasResult && (
              <Button
                title={isSaving ? 'Saving...' : 'Save'}
                variant="outline"
                onPress={handleSave}
                disabled={isSaving}
                icon={<Heart size={18} color={colors.accent.primary} />}
                style={styles.secondaryButton}
              />
            )}
            <Button
              title="Try Another"
              variant="outline"
              onPress={handleTryAnother}
              icon={<ArrowsClockwise size={18} color={colors.accent.primary} />}
              style={hasResult ? styles.secondaryButton : styles.fullButton}
            />
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  closeButton: {
    position: 'absolute',
    right: 20,
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
  },
  imageContainer: {
    alignItems: 'center',
    marginBottom: 24,
    position: 'relative',
  },
  resultImage: {
    width: 280,
    height: 380,
    borderRadius: radius.xl,
    zIndex: 2,
  },
  placeholderImage: {
    backgroundColor: colors.bg.tertiary,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  placeholderText: {
    ...typography.bodyMedium,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
  placeholderSub: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
    textAlign: 'center',
    opacity: 0.7,
  },
  imageBorder: {
    position: 'absolute',
    top: -3,
    left: '50%',
    marginLeft: -143,
    width: 286,
    height: 386,
    borderRadius: radius.xl + 3,
    backgroundColor: colors.accent.primary,
    opacity: 0.3,
    zIndex: 1,
  },
  assessmentCard: {
    marginBottom: 24,
    backgroundColor: colors.semantic.success + '15',
  },
  assessmentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  matchBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.semantic.success,
    justifyContent: 'center',
    alignItems: 'center',
  },
  assessmentTitle: {
    ...typography.headlineMedium,
    color: colors.semantic.success,
  },
  assessmentText: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    lineHeight: 22,
  },
  sectionTitle: {
    ...typography.labelMedium,
    color: colors.text.tertiary,
    marginBottom: 12,
  },
  itemsScroll: {
    gap: 12,
    marginBottom: 32,
  },
  itemCard: {
    width: 100,
    padding: 12,
    backgroundColor: colors.card.bg,
    borderRadius: radius.lg,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  itemThumb: {
    width: 60,
    height: 60,
    borderRadius: radius.md,
  },
  itemThumbPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemInitial: {
    fontSize: 22,
    fontWeight: '700',
  },
  itemName: {
    ...typography.bodySmall,
    color: colors.text.primary,
    textAlign: 'center',
  },
  itemBrand: {
    ...typography.labelSmall,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
  actions: {
    gap: 12,
  },
  secondaryActions: {
    flexDirection: 'row',
    gap: 12,
  },
  secondaryButton: {
    flex: 1,
  },
  fullButton: {
    flex: 1,
  },
});
