// app/tryon/result.tsx - Try-on result screen
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  Alert,
  Platform,
  ScrollView,
  Linking,
} from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import Animated, { FadeIn, FadeInUp, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { X, Heart, ArrowsClockwise, Warning, ShareNetwork, ShoppingBag } from '../../icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { Button } from '../../components/ui';
import { useStore, type SavedLook } from '../../store/useStore';
import { saveLookToDisk, getLookUri } from '../../services/lookStorage';
import { openShopUrl, searchProducts } from '../../services/api';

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
  const [sharing, setSharing] = useState(false);
  const [shopProducts, setShopProducts] = useState<any[]>([]);

  const hasResult = !!(tryOnResult && tryOnResult.length > 0);

  useEffect(() => {
    // Fetch related products for the shop section
    searchProducts({ limit: 6 })
      .then((res) => {
        if (res?.products?.length) {
          setShopProducts(res.products.slice(0, 6));
        }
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
    const id = Date.now().toString();
    // Save base64 to file system
    const meta = await saveLookToDisk(id, tryOnResult!);
    const look: SavedLook = {
      id: meta.id,
      imageBase64: '',
      createdAt: meta.createdAt,
      fileUri: getLookUri(meta.id),
    };
    addSavedLook(look);
    setSaved(true);
  };

  const handleShare = async () => {
    if (!hasResult) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSharing(true);
    try {
      const file = new File(Paths.cache, `stylebridge_tryon_${Date.now()}.jpg`);
      file.write(tryOnResult!, { encoding: 'base64' });
      await Sharing.shareAsync(file.uri, {
        mimeType: 'image/jpeg',
        dialogTitle: 'Share your try-on look',
      });
    } catch {
      Alert.alert('Could not share', 'Unable to open the share sheet.');
    } finally {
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
      {/* Close button */}
      <Pressable style={styles.closeButton} onPress={handleClose} accessibilityLabel="Close" accessibilityRole="button">
        <X size={22} color={colors.text.primary} weight="bold" />
      </Pressable>

      {/* Result image */}
      <Animated.View
        entering={FadeIn.delay(80).duration(360).easing(Easing.out(Easing.cubic))}
        style={styles.imageContainer}
      >
        {hasResult ? (
          <>
            <Image
              source={{ uri: `data:image/jpeg;base64,${tryOnResult}` }}
              style={styles.resultImage}
              resizeMode="cover"
            />
            <View style={styles.imageBorder} />
          </>
        ) : (
          <View style={[styles.resultImage, styles.placeholderImage]}>
            <Warning size={44} color={colors.text.tertiary} weight="thin" />
            <Text style={styles.placeholderText}>Generation failed</Text>
            <Text style={styles.placeholderSub}>
              Try again with a clearer full-body photo and a screenshot with a visible outfit.
            </Text>
          </View>
        )}
      </Animated.View>

      {/* Assessment pill */}
      {hasResult && (
        <Animated.View
          entering={FadeInUp.delay(200).duration(320).easing(Easing.out(Easing.cubic))}
          style={styles.assessmentPill}
        >
          <View style={styles.assessmentDot} />
          <Text style={styles.assessmentText} numberOfLines={2}>
            {(tryOnAssessment as string | undefined) || 'Looking great — outfit fits your style!'}
          </Text>
        </Animated.View>
      )}

      {/* Actions */}
      <Animated.View
        entering={FadeInUp.delay(260).duration(320).easing(Easing.out(Easing.cubic))}
        style={styles.actions}
      >
        {hasResult && (
          <View style={styles.actionsRow}>
            <Pressable
              style={[styles.actionBtn, saved && styles.actionBtnSaved]}
              onPress={handleSave}
              accessibilityLabel={saved ? 'Look saved' : 'Save this look'}
              accessibilityRole="button"
            >
              <Heart
                size={20}
                color={saved ? colors.text.inverse : colors.accent.primary}
                weight={saved ? 'fill' : 'regular'}
              />
              <Text style={[styles.actionBtnText, saved && styles.actionBtnTextSaved]}>
                {saved ? 'Saved!' : 'Save'}
              </Text>
            </Pressable>

            <Pressable style={styles.actionBtn} onPress={handleShare} disabled={sharing} accessibilityLabel="Share this look" accessibilityRole="button">
              <ShareNetwork size={20} color={colors.accent.primary} />
              <Text style={styles.actionBtnText}>Share</Text>
            </Pressable>
          </View>
        )}

        <Button
          title="Try Another Outfit"
          variant={hasResult ? 'outline' : 'primary'}
          onPress={handleTryAnother}
          icon={<ArrowsClockwise size={18} color={hasResult ? colors.accent.primary : colors.text.inverse} />}
          fullWidth
        />

        {hasResult && saved && (
          <Pressable onPress={() => router.replace('/wardrobe')}>
            <Text style={styles.viewSavedLink}>View Saved Looks →</Text>
          </Pressable>
        )}
      </Animated.View>

      {/* Shop Similar in Pakistan */}
      <Animated.View
        entering={FadeInUp.delay(400).duration(400).easing(Easing.out(Easing.cubic))}
        style={styles.shopSection}
      >
        <View style={styles.shopHeader}>
          <ShoppingBag size={20} color={colors.accent.primary} />
          <Text style={styles.shopTitle}>Shop Similar in Pakistan</Text>
        </View>
        <Text style={styles.shopSub}>Find similar outfits from top Pakistani brands</Text>

        {/* Product cards from API */}
        {shopProducts.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.productScroll}
            style={{ marginBottom: 16 }}
          >
            {shopProducts.map((p: any) => (
              <Pressable
                key={p.id}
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
                <Text style={styles.productName} numberOfLines={2}>{p.name}</Text>
                <Text style={styles.productBrand}>{p.brand_name || p.brand_id}</Text>
                {p.price_raw && <Text style={styles.productPrice}>{p.price_raw}</Text>}
              </Pressable>
            ))}
          </ScrollView>
        )}

        {/* Brand quick-links */}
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
      </Animated.View>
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
  closeButton: {
    alignSelf: 'flex-end',
    marginTop: 8,
    marginBottom: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card.bg,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  imageContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 16,
    minHeight: 380,
  },
  resultImage: {
    width: 260,
    height: 360,
    borderRadius: radius.xl,
    zIndex: 2,
  },
  placeholderImage: {
    backgroundColor: colors.bg.tertiary,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 24,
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
  imageBorder: {
    position: 'absolute',
    top: -3,
    left: '50%',
    marginLeft: -133,
    width: 266,
    height: 366,
    borderRadius: radius.xl + 3,
    backgroundColor: colors.accent.primary,
    opacity: 0.25,
    zIndex: 1,
  },
  assessmentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.card.bg,
    borderRadius: radius.full,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.card.border,
    marginBottom: 16,
    maxWidth: '90%',
  },
  assessmentDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent.primary,
    flexShrink: 0,
  },
  assessmentText: {
    ...typography.bodySmall,
    color: colors.text.secondary,
    flex: 1,
  },
  actions: {
    width: '100%',
    gap: 10,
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
    paddingVertical: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.card.bg,
    borderWidth: 1.5,
    borderColor: colors.accent.primary + '50',
  },
  actionBtnSaved: {
    backgroundColor: colors.accent.primary,
    borderColor: colors.accent.primary,
  },
  actionBtnText: {
    ...typography.labelMedium,
    color: colors.accent.primary,
  },
  actionBtnTextSaved: {
    color: colors.text.inverse,
  },
  viewSavedLink: {
    ...typography.bodySmall,
    color: colors.accent.primary,
    textDecorationLine: 'underline',
    paddingVertical: 4,
  },
  shopSection: {
    width: '100%',
    marginTop: 24,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: colors.card.border,
  },
  shopHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  shopTitle: {
    ...typography.headlineSmall,
    color: colors.text.primary,
  },
  shopSub: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
    marginBottom: 16,
  },
  productScroll: {
    gap: 12,
    paddingRight: 4,
  },
  productCard: {
    width: 140,
    backgroundColor: colors.card.bg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.card.border,
    overflow: 'hidden',
  },
  productImage: {
    width: '100%',
    height: 140,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  productName: {
    ...typography.labelSmall,
    color: colors.text.primary,
    paddingHorizontal: 8,
    paddingTop: 8,
    lineHeight: 16,
  },
  productBrand: {
    ...typography.labelSmall,
    color: colors.text.tertiary,
    paddingHorizontal: 8,
    paddingTop: 2,
    fontSize: 10,
  },
  productPrice: {
    ...typography.labelMedium,
    color: colors.accent.primary,
    paddingHorizontal: 8,
    paddingTop: 4,
    paddingBottom: 8,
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
  },
});
