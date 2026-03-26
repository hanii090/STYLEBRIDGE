// app/tryon/result.tsx - Try-on result screen (modernized)
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  ScrollView,
  FlatList,
  Dimensions,
} from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import Animated, { FadeInUp, FadeInDown, Easing, useSharedValue, useAnimatedStyle, withSpring, withSequence, withTiming, withDelay, interpolateColor, interpolate } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { X, Heart, ArrowsClockwise, Warning, ShareNetwork, ShoppingBag, Sparkle, LightbulbIcon } from '../../icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { useStore, type SavedLook } from '../../store/useStore';
import { saveLookToDisk, getLookUri } from '../../services/lookStorage';
import { openShopUrl, searchProducts } from '../../services/api';
import { useToast } from '../../components/ToastProvider';
import { track } from '../../services/analytics';

const { width: SCREEN_W } = Dimensions.get('window');
const IMAGE_W = Math.min(SCREEN_W - 40, 360);
const IMAGE_H = IMAGE_W * 1.4;

const PAKISTANI_BRANDS = [
  { name: 'Khaadi', url: 'https://khaadi.co.uk', color: '#8B4513' },
  { name: 'Maria B', url: 'https://mariab.pk', color: '#C9A96E' },
  { name: 'Sana Safinaz', url: 'https://sanasafinaz.com', color: '#6B9080' },
  { name: 'Sapphire', url: 'https://pk.sapphireonline.pk', color: '#4A6FA5' },
  { name: 'Limelight', url: 'https://limelight.pk', color: '#7CB342' },
  { name: 'Alkaram', url: 'https://alkaramstudio.com', color: '#B17457' },
  { name: 'Gul Ahmed', url: 'https://gulahmedtextile.com', color: '#8B5E3C' },
  { name: 'Beechtree', url: 'https://beechtree.pk', color: '#6B8E23' },
  { name: 'Edenrobe', url: 'https://edenrobe.com', color: '#4A4947' },
  { name: 'Bonanza Satrangi', url: 'https://bonanzasatrangi.com', color: '#D4A574' },
];

export default function TryOnResultScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { tryOnResult, setTryOnResult, tryOnAssessment, addSavedLook } = useStore();
  const [saved, setSaved] = useState(false);
  const toast = useToast();
  const [sharing, setSharing] = useState(false);
  const [shopProducts, setShopProducts] = useState<any[]>([]);

  const hasResult = !!(tryOnResult && tryOnResult.length > 0);

  // Save button animation
  const saveScale = useSharedValue(1);
  const saveProgress = useSharedValue(0);
  const saveStyle = useAnimatedStyle(() => ({
    transform: [{ scale: saveScale.value }],
    backgroundColor: interpolateColor(
      saveProgress.value,
      [0, 1],
      [colors.card.bg, colors.accent.primary],
    ),
    borderColor: interpolateColor(
      saveProgress.value,
      [0, 1],
      [colors.accent.primary + '40', colors.accent.primary],
    ),
  }));

  useEffect(() => {
    searchProducts({ limit: 6 })
      .then((res) => {
        if (res?.products?.length) setShopProducts(res.products.slice(0, 6));
      })
      .catch(() => {});
  }, []);

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTryOnResult(null);
    router.replace('/');
  };

  const handleSave = async () => {
    if (!hasResult || saved) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    saveScale.value = withSequence(
      withTiming(0.9, { duration: 80 }),
      withSpring(1.12, { damping: 6, stiffness: 200, mass: 0.4 }),
      withSpring(1, { damping: 12, stiffness: 180, mass: 0.5 }),
    );
    saveProgress.value = withTiming(1, { duration: 300 });
    const id = Date.now().toString();
    const meta = await saveLookToDisk(id, tryOnResult!);
    const look: SavedLook = {
      id: meta.id,
      imageBase64: '',
      createdAt: meta.createdAt,
      fileUri: getLookUri(meta.id),
    };
    addSavedLook(look);
    setSaved(true);
    toast.success('Look saved to your wardrobe!');
    track('look_saved');
  };

  const handleShare = async () => {
    if (!hasResult) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSharing(true);
    try {
      const file = new File(Paths.cache, `zeba_tryon_${Date.now()}.jpg`);
      const bin = atob(tryOnResult!);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      file.write(bytes);
      await Sharing.shareAsync(file.uri, {
        mimeType: 'image/jpeg',
        dialogTitle: 'Share your try-on look',
      });
    } catch {
      toast.error('Unable to open the share sheet.', 'Could Not Share');
    } finally {
      track('look_shared');
      setSharing(false);
    }
  };

  const handleTryAnother = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setTryOnResult(null);
    router.replace('/');
  };

  return (
    <ScrollView
      style={[styles.scrollContainer, { paddingTop: insets.top }]}
      contentContainerStyle={[styles.contentContainer, { paddingBottom: insets.bottom + 32 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable style={styles.closeButton} onPress={handleClose} accessibilityLabel="Close" accessibilityRole="button">
          <X size={18} color={colors.text.secondary} weight="bold" />
        </Pressable>
        {hasResult && (
          <Animated.View entering={FadeInDown.delay(300).duration(300)}>
            <View style={styles.resultBadge}>
              <Sparkle size={12} color={colors.metallic.gold} weight="fill" />
              <Text style={styles.resultBadgeText}>AI Generated</Text>
            </View>
          </Animated.View>
        )}
        <View style={{ width: 40 }} />
      </View>

      {/* Result image */}
      <Animated.View
        entering={FadeInDown.delay(80).duration(500).easing(Easing.out(Easing.cubic))}
        style={styles.imageContainer}
      >
        {hasResult ? (
          <View style={styles.imageFrame}>
            <Image
              source={{ uri: `data:image/jpeg;base64,${tryOnResult}` }}
              style={styles.resultImage}
              resizeMode="cover"
            />
            <View style={styles.imageShadowOverlay} />
          </View>
        ) : (
          <View style={[styles.imageFrame, styles.placeholderFrame]}>
            <View style={styles.placeholderInner}>
              <Warning size={44} color={colors.semantic.warning} weight="duotone" />
              <Text style={styles.placeholderText}>Couldn't generate look</Text>
              <Text style={styles.placeholderSub}>
                {(tryOnAssessment as string) || 'The AI was unable to create your try-on. This can happen with complex outfits or unclear photos.'}
              </Text>
              <View style={styles.placeholderTipRow}>
                <LightbulbIcon size={14} color={colors.accent.primary} weight="duotone" />
                <Text style={styles.placeholderTip}>Tips: Use a clear full-body photo and a screenshot showing the full outfit</Text>
              </View>
            </View>
          </View>
        )}
      </Animated.View>

      {/* Assessment pill */}
      {hasResult && (
        <Animated.View
          entering={FadeInUp.delay(300).duration(400).easing(Easing.out(Easing.cubic))}
          style={styles.assessmentCard}
        >
          <View style={styles.assessmentDot} />
          <Text style={styles.assessmentText} numberOfLines={2}>
            {(tryOnAssessment as string | undefined) || 'Looking great — outfit fits your style!'}
          </Text>
        </Animated.View>
      )}

      {/* Actions */}
      <Animated.View
        entering={FadeInUp.delay(400).duration(400).easing(Easing.out(Easing.cubic))}
        style={styles.actions}
      >
        {hasResult && (
          <View style={styles.actionsRow}>
            <Pressable onPress={handleSave} accessibilityLabel={saved ? 'Look saved' : 'Save this look'} accessibilityRole="button">
              <Animated.View style={[styles.actionBtn, saved && styles.actionBtnSaved, saveStyle]}>
                <Heart
                  size={20}
                  color={saved ? colors.text.inverse : colors.accent.primary}
                  weight={saved ? 'fill' : 'regular'}
                />
                <Text style={[styles.actionBtnText, saved && styles.actionBtnTextSaved]}>
                  {saved ? 'Saved!' : 'Save'}
                </Text>
              </Animated.View>
            </Pressable>

            <Pressable onPress={handleShare} disabled={sharing} accessibilityLabel="Share this look" accessibilityRole="button">
              <View style={styles.actionBtn}>
                <ShareNetwork size={20} color={colors.accent.primary} />
                <Text style={styles.actionBtnText}>Share</Text>
              </View>
            </Pressable>
          </View>
        )}

        {!hasResult ? (
          <Pressable style={styles.retryBtn} onPress={handleTryAnother}>
            <LinearGradient
              colors={[colors.accent.gradient1, colors.accent.gradient2]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.retryGradient}
            >
              <ArrowsClockwise size={18} color={colors.text.inverse} weight="bold" />
              <Text style={styles.retryBtnText}>Try Again</Text>
            </LinearGradient>
          </Pressable>
        ) : (
          <Pressable style={styles.tryAnotherBtn} onPress={handleTryAnother}>
            <ArrowsClockwise size={18} color={colors.accent.primary} />
            <Text style={styles.tryAnotherText}>Try Another Outfit</Text>
          </Pressable>
        )}

        {hasResult && saved && (
          <Pressable onPress={() => router.replace('/(tabs)/wardrobe')} style={styles.viewSavedBtn}>
            <Text style={styles.viewSavedLink}>View Saved Looks →</Text>
          </Pressable>
        )}
      </Animated.View>

      {/* Shop Similar in Pakistan — only show on success */}
      {hasResult && <Animated.View
        entering={FadeInUp.delay(550).duration(400).easing(Easing.out(Easing.cubic))}
        style={styles.shopSection}
      >
        <View style={styles.shopHeader}>
          <View style={styles.shopIconBg}>
            <ShoppingBag size={18} color={colors.accent.primary} weight="duotone" />
          </View>
          <View>
            <Text style={styles.shopTitle}>Shop Similar</Text>
            <Text style={styles.shopSub}>Top Pakistani brands</Text>
          </View>
        </View>

        {shopProducts.length > 0 && (
          <>
            {/* ⚡ Bolt: Replaced ScrollView + map with FlatList for view recycling to improve rendering performance for product cards */}
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.productScroll}
            style={{ marginBottom: 16 }}
            data={shopProducts}
            keyExtractor={(p) => p.id}
            renderItem={({ item: p }: any) => (
              <Pressable
                style={styles.productCard}
                onPress={() => openShopUrl(p.shop_url || '', { productId: p.id, brandId: p.brand_id, productName: p.name })}
              >
                {p.images?.[0] ? (
                  <Image source={{ uri: p.images[0] }} style={styles.productImage} resizeMode="cover" />
                ) : (
                  <View style={[styles.productImage, { backgroundColor: colors.bg.tertiary, justifyContent: 'center', alignItems: 'center' }]}>
                    <ShoppingBag size={24} color={colors.text.tertiary} />
                  </View>
                )}
                <View style={styles.productInfo}>
                  <Text style={styles.productName} numberOfLines={2}>{p.name}</Text>
                  <Text style={styles.productBrand}>{p.brand_name || p.brand_id}</Text>
                  {p.price_raw && <Text style={styles.productPrice}>{p.price_raw}</Text>}
                </View>
              </Pressable>
            )}
            initialNumToRender={3}
          />
          </>
        )}

        <View style={styles.brandsGrid}>
          {PAKISTANI_BRANDS.map((brand) => (
            <Pressable
              key={brand.name}
              style={styles.brandChip}
              onPress={() => openShopUrl(brand.url, { brandId: brand.name.toLowerCase().replace(/\s+/g, '_') })}
            >
              <View style={[styles.brandDot, { backgroundColor: brand.color }]} />
              <Text style={styles.brandName}>{brand.name}</Text>
            </Pressable>
          ))}
        </View>
      </Animated.View>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  contentContainer: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 8,
    marginBottom: 16,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.bg.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  resultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.metallic.gold + '15',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.metallic.gold + '25',
  },
  resultBadgeText: {
    fontSize: 10,
    fontFamily: 'DMSans_600SemiBold',
    color: colors.metallic.gold,
    letterSpacing: 0.5,
  },
  imageContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  imageFrame: {
    borderRadius: radius['2xl'],
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
    backgroundColor: colors.card.bg,
    borderWidth: 2,
    borderColor: colors.card.border,
  },
  resultImage: {
    width: IMAGE_W,
    height: IMAGE_H,
  },
  imageShadowOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 40,
    backgroundColor: 'transparent',
  },
  placeholderFrame: {
    borderColor: colors.bg.tertiary,
    borderStyle: 'dashed',
  },
  placeholderInner: {
    width: IMAGE_W,
    height: IMAGE_H,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 24,
    backgroundColor: colors.bg.secondary,
  },
  placeholderText: {
    ...typography.headlineSmall,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  placeholderSub: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
    textAlign: 'center',
    lineHeight: 18,
  },
  placeholderTipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  placeholderTip: {
    ...typography.caption,
    color: colors.text.tertiary,
    textAlign: 'center',
    fontFamily: 'DMSans_500Medium',
    lineHeight: 16,
    flex: 1,
  },
  retryBtn: {
    width: '100%',
    borderRadius: radius.full,
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  retryGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 18,
    borderRadius: radius.full,
  },
  retryBtnText: {
    ...typography.labelLarge,
    color: colors.text.inverse,
    fontSize: 17,
  },
  assessmentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.card.border,
    marginBottom: 20,
    maxWidth: '95%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  assessmentDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.semantic.success,
    flexShrink: 0,
  },
  assessmentText: {
    ...typography.bodySmall,
    color: colors.text.secondary,
    flex: 1,
    lineHeight: 18,
  },
  actions: {
    width: '100%',
    gap: 12,
    alignItems: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: radius.xl,
    backgroundColor: colors.card.bg,
    borderWidth: 1.5,
    borderColor: colors.accent.primary + '40',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  actionBtnSaved: {
    backgroundColor: colors.accent.primary,
    borderColor: colors.accent.primary,
    shadowColor: colors.accent.primary,
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  actionBtnText: {
    ...typography.labelLarge,
    color: colors.accent.primary,
  },
  actionBtnTextSaved: {
    color: colors.text.inverse,
  },
  tryAnotherBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    paddingVertical: 16,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.card.border,
    backgroundColor: colors.bg.secondary,
  },
  tryAnotherText: {
    ...typography.labelLarge,
    color: colors.accent.primary,
  },
  viewSavedBtn: {
    paddingVertical: 4,
  },
  viewSavedLink: {
    ...typography.bodySmall,
    color: colors.accent.primary,
    fontFamily: 'DMSans_600SemiBold',
  },
  shopSection: {
    width: '100%',
    marginTop: 28,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: colors.card.border,
  },
  shopHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  shopIconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.accent.muted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shopTitle: {
    ...typography.headlineSmall,
    color: colors.text.primary,
  },
  shopSub: {
    ...typography.caption,
    color: colors.text.tertiary,
    marginTop: 1,
  },
  productScroll: {
    gap: 10,
    paddingRight: 4,
  },
  productCard: {
    width: 140,
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.card.border,
    overflow: 'hidden',
  },
  productImage: {
    width: '100%',
    height: 140,
  },
  productInfo: {
    padding: 10,
    gap: 2,
  },
  productName: {
    ...typography.labelSmall,
    color: colors.text.primary,
    lineHeight: 15,
    textTransform: 'none' as any,
    letterSpacing: 0,
  },
  productBrand: {
    ...typography.caption,
    color: colors.text.tertiary,
    fontSize: 10,
  },
  productPrice: {
    ...typography.labelLarge,
    color: colors.accent.primary,
    marginTop: 2,
  },
  brandsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  brandChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.full,
    backgroundColor: colors.bg.secondary,
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  brandDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  brandName: {
    ...typography.labelSmall,
    color: colors.text.secondary,
    textTransform: 'none' as any,
    letterSpacing: 0,
  },
});
