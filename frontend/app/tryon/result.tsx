// app/tryon/result.tsx - Premium try-on result screen
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  ScrollView,
  Dimensions,
} from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import Animated, {
  FadeInUp,
  FadeInDown,
  Easing,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
  withDelay,
  interpolateColor,
  ZoomIn,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { X, Heart, ArrowsClockwise, Warning, ShareNetwork, ShoppingBag, Sparkle, LightbulbIcon } from '../../icons';
import { colors } from '../../theme/colors';
import { typography, fonts } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { useStore, type SavedLook } from '../../store/useStore';
import { saveLookToDisk, getLookUri } from '../../services/lookStorage';
import { openShopUrl, searchProducts } from '../../services/api';
import { useToast } from '../../components/ToastProvider';
import { track } from '../../services/analytics';

// Map store gender label to API gender param
function toApiGender(g: string): string | undefined {
  if (g === 'Women') return 'women';
  if (g === 'Men') return 'men';
  if (g === 'Kids') return 'kids';
  return undefined; // 'All' → no filter
}

const { width: SCREEN_W } = Dimensions.get('window');
const IMAGE_W = Math.min(SCREEN_W - 40, 360);
const IMAGE_H = IMAGE_W * 1.38;

const PAKISTANI_BRANDS = [
  { name: 'Khaadi',          url: 'https://khaadi.co.uk',           color: '#8B4513' },
  { name: 'Maria B',         url: 'https://mariab.pk',              color: '#C9A96E' },
  { name: 'Sana Safinaz',    url: 'https://sanasafinaz.com',        color: '#6B9080' },
  { name: 'Sapphire',        url: 'https://pk.sapphireonline.pk',   color: '#4A6FA5' },
  { name: 'Limelight',       url: 'https://limelight.pk',           color: '#7CB342' },
  { name: 'Alkaram',         url: 'https://alkaramstudio.com',      color: '#B17457' },
  { name: 'Gul Ahmed',       url: 'https://gulahmedtextile.com',    color: '#8B5E3C' },
  { name: 'Beechtree',       url: 'https://beechtree.pk',           color: '#6B8E23' },
  { name: 'Edenrobe',        url: 'https://edenrobe.com',           color: '#4A4947' },
  { name: 'Bonanza Satrangi', url: 'https://bonanzasatrangi.com',   color: '#D4A574' },
];

export default function TryOnResultScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { tryOnResult, setTryOnResult, tryOnAssessment, addSavedLook, selectedGender } = useStore();
  const [saved, setSaved] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shopProducts, setShopProducts] = useState<any[]>([]);
  const [similarProducts, setSimilarProducts] = useState<any[]>([]);
  const toast = useToast();

  const hasResult = !!(tryOnResult && tryOnResult.length > 0);

  // Save button animation
  const saveScale = useSharedValue(1);
  const saveProgress = useSharedValue(0);
  const saveStyle = useAnimatedStyle(() => ({
    transform: [{ scale: saveScale.value }],
    backgroundColor: interpolateColor(saveProgress.value, [0, 1], [colors.card.bg, colors.accent.primary]),
    borderColor: interpolateColor(saveProgress.value, [0, 1], [colors.card.border, colors.accent.primary]),
  }));

  // Image reveal
  const imageScale = useSharedValue(0.92);
  const imageOpacity = useSharedValue(0);
  useEffect(() => {
    imageScale.value = withDelay(100, withSpring(1, { damping: 14, stiffness: 90 }));
    imageOpacity.value = withDelay(100, withTiming(1, { duration: 500 }));
  }, []);
  const imageRevealStyle = useAnimatedStyle(() => ({
    transform: [{ scale: imageScale.value }],
    opacity: imageOpacity.value,
  }));

  useEffect(() => {
    if (!hasResult) return;
    const genderParam = toApiGender(selectedGender);
    // Fetch 8 products; first 4 = "Shop This Look", next 4 = "You May Also Like"
    searchProducts({ limit: 8, gender: genderParam })
      .then((res) => {
        if (res?.products?.length) {
          setShopProducts(res.products.slice(0, 4));
          setSimilarProducts(res.products.slice(4, 8));
        }
      })
      .catch(() => {});
    track('suggestion_viewed', { gender: genderParam ?? 'all' });
  }, [hasResult, selectedGender]);

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setTryOnResult(null);
    router.replace('/');
  };

  const handleSave = async () => {
    if (!hasResult || saved) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    saveScale.value = withSequence(
      withTiming(0.88, { duration: 80 }),
      withSpring(1.14, { damping: 6, stiffness: 220 }),
      withSpring(1, { damping: 12 }),
    );
    saveProgress.value = withTiming(1, { duration: 280 });
    const id = Date.now().toString();
    const meta = await saveLookToDisk(id, tryOnResult!);
    addSavedLook({ id: meta.id, imageBase64: '', createdAt: meta.createdAt, fileUri: getLookUri(meta.id) });
    setSaved(true);
    toast.success('Look saved to your wardrobe!');
    track('look_saved');
  };

  const handleShare = async () => {
    if (!hasResult) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setSharing(true);
    try {
      const file = new File(Paths.cache, `zeba_tryon_${Date.now()}.jpg`);
      const bin = atob(tryOnResult!);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      file.write(bytes);
      await Sharing.shareAsync(file.uri, { mimeType: 'image/jpeg', dialogTitle: 'Share your Zeba look' });
    } catch {
      toast.error('Unable to open the share sheet.', 'Could Not Share');
    } finally {
      track('look_shared');
      setSharing(false);
    }
  };

  const handleTryAnother = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setTryOnResult(null);
    router.replace('/');
  };

  return (
    <ScrollView
      style={[styles.scrollContainer, { paddingTop: insets.top }]}
      contentContainerStyle={[styles.contentContainer, { paddingBottom: insets.bottom + 40 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable style={styles.closeButton} onPress={handleClose} accessibilityLabel="Close" accessibilityRole="button">
          <X size={17} color={colors.text.secondary} weight="bold" />
        </Pressable>
        {hasResult && (
          <Animated.View entering={ZoomIn.delay(400).duration(350)} style={styles.resultBadge}>
            <Sparkle size={12} color={colors.metallic.gold} weight="fill" />
            <Text style={styles.resultBadgeText}>AI Generated</Text>
          </Animated.View>
        )}
        <View style={{ width: 40 }} />
      </View>

      {/* Result image with reveal */}
      <Animated.View style={[styles.imageContainer, imageRevealStyle]}>
        {hasResult ? (
          <View style={styles.imageFrame}>
            <Image
              source={{ uri: `data:image/jpeg;base64,${tryOnResult}` }}
              style={styles.resultImage}
              resizeMode="cover"
            />
            {/* Subtle bottom gradient for premium feel */}
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.06)']}
              style={styles.imageBottomGrad}
            />
          </View>
        ) : (
          <View style={[styles.imageFrame, styles.placeholderFrame]}>
            <View style={styles.placeholderInner}>
              <View style={styles.warningIcon}>
                <Warning size={36} color={colors.semantic.warning} weight="duotone" />
              </View>
              <Text style={styles.placeholderText}>Couldn't generate look</Text>
              <Text style={styles.placeholderSub}>
                {(tryOnAssessment as string) ||
                  'The AI was unable to process this combination. Clear full-body photos work best.'}
              </Text>
              <View style={styles.tipRow}>
                <LightbulbIcon size={13} color={colors.accent.primary} weight="duotone" />
                <Text style={styles.tipText}>
                  Tips: Use a clear full-body photo in good lighting with a screenshot showing the full outfit
                </Text>
              </View>
            </View>
          </View>
        )}
      </Animated.View>

      {/* Assessment pill */}
      {hasResult && (
        <Animated.View entering={FadeInUp.delay(350).duration(400)} style={styles.assessmentCard}>
          <View style={styles.assessmentDot} />
          <Text style={styles.assessmentText} numberOfLines={2}>
            {(tryOnAssessment as string) || 'Looking amazing — the outfit suits you perfectly!'}
          </Text>
        </Animated.View>
      )}

      {/* Action buttons */}
      <Animated.View entering={FadeInUp.delay(450).duration(380)} style={styles.actions}>
        {hasResult && (
          <View style={styles.actionsRow}>
            <Pressable
              onPress={handleSave}
              accessibilityLabel={saved ? 'Look saved' : 'Save look'}
              accessibilityRole="button"
              style={{ flex: 1 }}
            >
              <Animated.View style={[styles.actionBtn, saveStyle]}>
                <Heart size={19} color={saved ? '#FFF' : colors.accent.primary} weight={saved ? 'fill' : 'regular'} />
                <Text style={[styles.actionBtnText, saved && styles.actionBtnTextSaved]}>
                  {saved ? 'Saved!' : 'Save'}
                </Text>
              </Animated.View>
            </Pressable>

            <Pressable
              onPress={handleShare}
              disabled={sharing}
              accessibilityLabel="Share look"
              accessibilityRole="button"
              style={{ flex: 1 }}
            >
              <View style={[styles.actionBtn, sharing && { opacity: 0.6 }]}>
                <ShareNetwork size={19} color={colors.accent.primary} />
                <Text style={styles.actionBtnText}>{sharing ? 'Sharing…' : 'Share'}</Text>
              </View>
            </Pressable>
          </View>
        )}

        {/* Primary action */}
        {!hasResult ? (
          <Pressable style={styles.retryBtn} onPress={handleTryAnother}>
            <LinearGradient
              colors={[colors.accent.gradient1, colors.accent.gradient2]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={styles.retryGradient}
            >
              <ArrowsClockwise size={18} color="#FFF" weight="bold" />
              <Text style={styles.retryBtnText}>Try Again</Text>
            </LinearGradient>
          </Pressable>
        ) : (
          <Pressable style={styles.tryAnotherBtn} onPress={handleTryAnother}>
            <ArrowsClockwise size={17} color={colors.accent.primary} />
            <Text style={styles.tryAnotherText}>Try Another Outfit</Text>
          </Pressable>
        )}

        {hasResult && saved && (
          <Pressable onPress={() => router.replace('/(tabs)/wardrobe')} style={styles.viewSavedBtn}>
            <Text style={styles.viewSavedLink}>View Saved Looks →</Text>
          </Pressable>
        )}
      </Animated.View>

      {/* Shop sections — only on success */}
      {hasResult && (
        <Animated.View entering={FadeInUp.delay(600).duration(400)} style={styles.shopSection}>

          {/* Section 1: Shop This Look */}
          <View style={styles.shopHeader}>
            <View style={styles.shopIconBg}>
              <ShoppingBag size={17} color={colors.accent.primary} weight="duotone" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.shopTitle}>Shop This Look</Text>
              <Text style={styles.shopSub}>
                {selectedGender && selectedGender !== 'All' ? `${selectedGender}'s fashion` : 'Top Pakistani brands'}
              </Text>
            </View>
            {selectedGender && selectedGender !== 'All' && (
              <View style={styles.genderFilterPill}>
                <Text style={styles.genderFilterText}>{selectedGender}</Text>
              </View>
            )}
          </View>

          {shopProducts.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.productScroll}
              style={{ marginBottom: 20 }}
            >
              {shopProducts.map((p: any) => (
                <Pressable
                  key={p.id}
                  style={styles.productCard}
                  onPress={() => {
                    track('recommendation_tapped', { product_id: p.id, section: 'exact', gender: toApiGender(selectedGender) ?? 'all' });
                    openShopUrl(p.shop_url || '');
                  }}
                >
                  {p.images?.[0] ? (
                    <Image source={{ uri: p.images[0] }} style={styles.productImage} resizeMode="cover" />
                  ) : (
                    <View style={[styles.productImage, { backgroundColor: colors.bg.tertiary, justifyContent: 'center', alignItems: 'center' }]}>
                      <ShoppingBag size={22} color={colors.text.tertiary} />
                    </View>
                  )}
                  <View style={styles.productInfo}>
                    <Text style={styles.productName} numberOfLines={2}>{p.name}</Text>
                    <Text style={styles.productBrand}>{p.brand_name || p.brand_id}</Text>
                    {(p.price_gbp || p.price_pkr) && (
                      <Text style={styles.productPrice}>
                        {p.price_gbp ? `£${p.price_gbp}` : `PKR ${(p.price_pkr as number)?.toLocaleString()}`}
                      </Text>
                    )}
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.emptyProducts}>
              <ShoppingBag size={24} color={colors.text.tertiary} />
              <Text style={styles.emptyProductsText}>Loading products…</Text>
            </View>
          )}

          {/* Section 2: You May Also Like */}
          {similarProducts.length > 0 && (
            <>
              <View style={[styles.shopHeader, { marginTop: 4 }]}>
                <View style={[styles.shopIconBg, { backgroundColor: colors.metallic.gold + '15' }]}>
                  <Sparkle size={17} color={colors.metallic.gold} weight="duotone" />
                </View>
                <View>
                  <Text style={styles.shopTitle}>You May Also Like</Text>
                  <Text style={styles.shopSub}>Curated alternatives</Text>
                </View>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.productScroll}
                style={{ marginBottom: 20 }}
              >
                {similarProducts.map((p: any) => (
                  <Pressable
                    key={p.id}
                    style={styles.productCard}
                    onPress={() => {
                      track('recommendation_tapped', { product_id: p.id, section: 'similar', gender: toApiGender(selectedGender) ?? 'all' });
                      openShopUrl(p.shop_url || '');
                    }}
                  >
                    {p.images?.[0] ? (
                      <Image source={{ uri: p.images[0] }} style={styles.productImage} resizeMode="cover" />
                    ) : (
                      <View style={[styles.productImage, { backgroundColor: colors.bg.tertiary, justifyContent: 'center', alignItems: 'center' }]}>
                        <ShoppingBag size={22} color={colors.text.tertiary} />
                      </View>
                    )}
                    <View style={styles.productInfo}>
                      <Text style={styles.productName} numberOfLines={2}>{p.name}</Text>
                      <Text style={styles.productBrand}>{p.brand_name || p.brand_id}</Text>
                      {(p.price_gbp || p.price_pkr) && (
                        <Text style={styles.productPrice}>
                          {p.price_gbp ? `£${p.price_gbp}` : `PKR ${(p.price_pkr as number)?.toLocaleString()}`}
                        </Text>
                      )}
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            </>
          )}

          {/* Browse by brand */}
          <View style={styles.brandsLabel}>
            <Text style={styles.brandsSectionTitle}>Browse Brands</Text>
          </View>
          <View style={styles.brandsGrid}>
            {PAKISTANI_BRANDS.map((brand) => (
              <Pressable
                key={brand.name}
                style={styles.brandChip}
                onPress={() => {
                  track('recommendation_tapped', { brand: brand.name, section: 'brand_chip' });
                  openShopUrl(brand.url);
                }}
              >
                <View style={[styles.brandDot, { backgroundColor: brand.color }]} />
                <Text style={styles.brandName}>{brand.name}</Text>
              </Pressable>
            ))}
          </View>
        </Animated.View>
      )}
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
    marginTop: 10,
    marginBottom: 20,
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
    marginBottom: 16,
  },
  imageFrame: {
    borderRadius: 28,
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 28,
    elevation: 14,
    borderWidth: 1.5,
    borderColor: colors.card.border,
    backgroundColor: colors.bg.secondary,
  },
  resultImage: {
    width: IMAGE_W,
    height: IMAGE_H,
  },
  imageBottomGrad: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 48,
  },
  placeholderFrame: {
    borderColor: colors.card.border,
    borderStyle: 'dashed',
    shadowOpacity: 0,
    elevation: 0,
  },
  placeholderInner: {
    width: IMAGE_W,
    height: IMAGE_H,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 28,
    backgroundColor: colors.bg.secondary,
  },
  warningIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.semantic.warning + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 17,
    color: colors.text.primary,
    textAlign: 'center',
  },
  placeholderSub: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: colors.text.tertiary,
    textAlign: 'center',
    lineHeight: 20,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: 8,
    backgroundColor: colors.accent.muted,
    padding: 12,
    borderRadius: 12,
  },
  tipText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    color: colors.text.secondary,
    lineHeight: 17,
    flex: 1,
  },
  assessmentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.xl,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.card.border,
    marginBottom: 20,
    maxWidth: '100%',
  },
  assessmentDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.semantic.success,
    flexShrink: 0,
  },
  assessmentText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: colors.text.secondary,
    flex: 1,
    lineHeight: 19,
  },
  actions: {
    width: '100%',
    gap: 10,
    alignItems: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: radius.xl,
    backgroundColor: colors.card.bg,
    borderWidth: 1.5,
    borderColor: colors.card.border,
  },
  actionBtnText: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 14,
    color: colors.accent.primary,
  },
  actionBtnTextSaved: {
    color: '#FFF',
  },
  retryBtn: {
    width: '100%',
    borderRadius: radius.full,
    overflow: 'hidden',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 8,
  },
  retryGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 18,
  },
  retryBtnText: {
    fontFamily: 'DMSans_700Bold',
    color: '#FFF',
    fontSize: 17,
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
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 14,
    color: colors.accent.primary,
  },
  viewSavedBtn: {
    paddingVertical: 6,
  },
  viewSavedLink: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 13,
    color: colors.accent.primary,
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
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 16,
    color: colors.text.primary,
  },
  shopSub: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: 1,
  },
  productScroll: {
    gap: 10,
    paddingRight: 4,
  },
  productCard: {
    width: 138,
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.card.border,
    overflow: 'hidden',
  },
  productImage: {
    width: '100%',
    height: 138,
  },
  productInfo: {
    padding: 10,
    gap: 2,
  },
  productName: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    color: colors.text.primary,
    lineHeight: 16,
  },
  productBrand: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 10,
    color: colors.text.tertiary,
  },
  productPrice: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 12,
    color: colors.accent.primary,
    marginTop: 2,
  },
  genderFilterPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: colors.accent.muted,
    borderWidth: 1,
    borderColor: colors.accent.primary + '40',
  },
  genderFilterText: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 11,
    color: colors.accent.primary,
  },
  emptyProducts: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 20,
    paddingHorizontal: 4,
    marginBottom: 16,
  },
  emptyProductsText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: colors.text.tertiary,
  },
  brandsLabel: {
    marginBottom: 10,
  },
  brandsSectionTitle: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 13,
    color: colors.text.secondary,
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
    paddingHorizontal: 13,
    borderRadius: radius.full,
    backgroundColor: colors.bg.secondary,
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  brandDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  brandName: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    color: colors.text.secondary,
  },
});
