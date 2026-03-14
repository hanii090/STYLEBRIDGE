// app/translate/[id].tsx - Translation result with warm design
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  Share,
  Alert,
  Linking,
  Modal,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  CaretLeft,
  Heart,
  ShareNetwork,
  UserFocus,
  Lamp,
  ShoppingBag,
  ArrowRight,
} from '../../icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, radius } from '../../theme/spacing';
import { Card, Button, Chip, DirectionTag } from '../../components/ui';
import { useStore, Translation, ProductMatch } from '../../store/useStore';
import { saveTranslation as saveTranslationAPI, openShopUrl } from '../../services/api';
import { ProductCard } from '../../components/translate/ProductCard';

const BRAND_URLS: Record<string, string> = {
  'Khaadi': 'https://khaadi.co.uk',
  'Maria B': 'https://mariab.pk',
  'Sana Safinaz': 'https://sanasafinaz.com',
  'Limelight': 'https://limelight.pk',
  'Beechtree': 'https://beechtree.pk',
  'Alkaram Studio': 'https://alkaramstudio.com',
  'Bonanza Satrangi': 'https://bonanzasatrangi.com',
  'Nishat Linen': 'https://nishat.net',
  'Outfitters': 'https://outfitters.com.pk',
  'Janan': 'https://janan.com',
  'Burooj': 'https://burooj.co.uk',
  'Sapphire': 'https://pk.sapphireonline.pk',
  'Gul Ahmed': 'https://gulahmedtextile.com',
  'Elan': 'https://elan.com.pk',
  'Kayseria': 'https://kayseria.com',
  'Saya': 'https://shopsaya.pk',
  'Asim Jofa': 'https://asimjofa.com',
  'Republic Womenswear': 'https://republicwomenswear.com',
  'Motifz': 'https://motifz.com',
  'Baroque': 'https://baroque.pk',
  'Rang Rasiya': 'https://rangrasiya.com',
  'Edenrobe': 'https://edenrobe.com',
  'Cross Stitch': 'https://cs-couture.com',
  'Zellbury': 'https://zellbury.com',
  'Charizma': 'https://charizmaonline.com',
};

const FABRIC_GUIDE: Record<string, { desc: string; care: string; season: string }> = {
  Lawn:       { desc: 'Lightweight cotton muslin, perfect for Pakistani summers.', care: 'Machine wash cold, line dry.', season: 'Summer / Spring' },
  Khaddar:    { desc: 'Thick hand-woven cotton, warm and textured.', care: 'Hand wash or dry clean.', season: 'Winter / Autumn' },
  Karandi:    { desc: 'Wool-mix fabric — warm, slightly rough feel.', care: 'Dry clean recommended.', season: 'Winter' },
  Chiffon:    { desc: 'Lightweight, sheer and flowy — ideal for festive dupattas.', care: 'Dry clean or delicate wash.', season: 'All seasons' },
  Georgette:  { desc: 'Heavier than chiffon, draped and elegant for formal wear.', care: 'Dry clean or delicate wash.', season: 'All seasons' },
  Silk:       { desc: 'Luxurious natural protein fibre — premium sheen and drape.', care: 'Dry clean only.', season: 'Festive / Winter' },
  Organza:    { desc: 'Crisp, sheer fabric often used for bridal dupattas.', care: 'Dry clean only.', season: 'Festive / Bridal' },
  Net:        { desc: 'Open-weave mesh, typically used for heavily embellished dupattas.', care: 'Dry clean only.', season: 'Festive / Bridal' },
  Cotton:     { desc: 'Breathable, everyday staple — comfortable and easy to wear.', care: 'Machine wash cold.', season: 'All seasons' },
  Linen:      { desc: 'Crisp natural fibre, wrinkles easily but breathes exceptionally well.', care: 'Machine wash cold, tumble low.', season: 'Summer' },
  Denim:      { desc: 'Durable twill cotton — the global casual staple.', care: 'Machine wash cold, inside out.', season: 'All seasons' },
  Velvet:     { desc: 'Rich, cut-pile fabric — opulent for winter and bridal wear.', care: 'Dry clean only.', season: 'Winter / Festive' },
};

const getBrandShopUrl = (brand: string, itemName: string): string => {
  const homepage = BRAND_URLS[brand];
  if (homepage) {
    const q = encodeURIComponent(itemName);
    return `${homepage}/search?q=${q}`;
  }
  return `https://www.google.com/search?q=${encodeURIComponent(brand + ' ' + itemName + ' Pakistan')}`;
};

export default function TranslationResultScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [fabricModal, setFabricModal] = useState<string | null>(null);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { currentTranslation, savedTranslations, recentTranslations, saveTranslation, unsaveTranslation, setTryOnOutfit } = useStore();
  const [isSaved, setIsSaved] = useState(false);
  const [productMatches, setProductMatches] = useState<ProductMatch[]>([]);

  const translation: Translation | null =
    currentTranslation?.id === id
      ? (currentTranslation as Translation)
      : (savedTranslations.find((t) => t.id === id) as Translation | undefined) ??
        (recentTranslations.find((t) => t.id === id) as Translation | undefined) ??
        null;

  useEffect(() => {
    // Pull product_matches that were stored alongside the translation
    const src = translation as any;
    const stored = src?.product_matches as ProductMatch[] | undefined;
    if (stored && stored.length > 0) {
      setProductMatches(stored);
    }
  }, [translation]);

  useEffect(() => {
    setIsSaved(savedTranslations.some((t) => t.id === translation?.id));
  }, [savedTranslations, translation]);

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleSave = async () => {
    if (!translation) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (isSaved) {
      unsaveTranslation(translation.id);
      setIsSaved(false);
    } else {
      saveTranslation(translation as Translation);
      setIsSaved(true);
      try { await saveTranslationAPI(translation as Translation); } catch { /* silent — local already saved */ }
    }
  };

  const handleTryOn = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setTryOnOutfit(translation as Translation);
    router.push('/tryon');
  };

  if (!translation) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={styles.errorText}>Translation not found</Text>
        <Pressable onPress={() => router.back()} style={{ marginTop: 16 }}>
          <Text style={{ color: colors.accent.primary, ...typography.labelLarge }}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable style={styles.backButton} onPress={handleBack}>
          <CaretLeft size={24} color={colors.text.primary} weight="bold" />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>{translation?.title || 'Translation'}</Text>
        <View style={styles.headerRight}>
          <Pressable
            style={styles.headerIconBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              const msg = encodeURIComponent(
                `Check out this look: "${translation?.title}" — translated with StyleBridge ✨`
              );
              Linking.openURL(`whatsapp://send?text=${msg}`).catch(() =>
                Alert.alert('WhatsApp not installed', 'Install WhatsApp to share this look.')
              );
            }}
          >
            <Text style={styles.whatsappIcon}>💬</Text>
          </Pressable>
          <Pressable style={styles.saveButton} onPress={handleSave}>
            <Heart
              size={24}
              color={isSaved ? colors.accent.primary : colors.text.tertiary}
              weight={isSaved ? 'fill' : 'regular'}
            />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingBottom: 140 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Source Preview */}
        <Animated.View entering={FadeInDown.delay(100).duration(320).easing(Easing.out(Easing.cubic))}>
          <View style={styles.sourcePreview}>
            <Image
              source={{ uri: translation.sourceImage }}
              style={styles.sourceImage}
              resizeMode="cover"
            />
            <View style={styles.sourceOverlay}>
              <DirectionTag direction={translation.direction as any} />
            </View>
          </View>
        </Animated.View>

        {/* Vibes */}
        <Animated.View
          entering={FadeInDown.delay(150).duration(320).easing(Easing.out(Easing.cubic))}
          style={styles.vibesContainer}
        >
          {translation.vibes.map((vibe) => (
            <Chip key={vibe} label={vibe} size="small" />
          ))}
        </Animated.View>

        {/* Cultural Context */}
        <Animated.View entering={FadeInDown.delay(200).duration(320).easing(Easing.out(Easing.cubic))}>
          <Card variant="elevated" style={styles.contextCard}>
            <View style={styles.contextHeader}>
              <Lamp size={20} color={colors.accent.primary} weight="duotone" />
              <Text style={styles.contextLabel}>Cultural Context</Text>
            </View>
            <Text style={styles.contextText}>{translation.culturalContext}</Text>
          </Card>
        </Animated.View>

        {/* Products Section */}
        <Animated.View entering={FadeInDown.delay(250).duration(320).easing(Easing.out(Easing.cubic))}>
          <Text style={styles.sectionTitle}>Your Translated Look</Text>
        </Animated.View>

        {/* 3-Tier Product Matches (from real catalogue) */}
        {productMatches.length > 0 ? (
          productMatches.map((match, index) => (
            <Animated.View
              key={match.id}
              entering={FadeInUp.delay(280 + index * 70).duration(320).easing(Easing.out(Easing.cubic))}
            >
              <ProductCard
                product={match}
                index={index}
                onTryOn={(product) => {
                  router.push({
                    pathname: '/tryon',
                    params: {
                      outfitImageUrl: product.imageUrl || '',
                      outfitTitle: product.name,
                    },
                  } as any);
                }}
              />
            </Animated.View>
          ))
        ) : (
          /* Fallback: simple translated items list */
          translation.translatedItems.map((item: any, index: number) => (
            <Animated.View
              key={item.id}
              entering={FadeInUp.delay(300 + index * 80).duration(320).easing(Easing.out(Easing.cubic))}
            >
              <Card variant="elevated" style={styles.productCard}>
                <View style={styles.productContent}>
                  <View style={[styles.colorSwatch, { backgroundColor: item.color }]} />
                  <View style={styles.productInfo}>
                    <Text style={styles.productName}>{item.name}</Text>
                    <Text style={styles.productBrand}>{item.brand}</Text>
                    <View style={styles.chipRow}>
                      <Chip label={item.occasion} size="small" />
                      {item.fabric && FABRIC_GUIDE[item.fabric] && (
                        <Pressable
                          style={styles.fabricChip}
                          onPress={() => setFabricModal(item.fabric)}
                        >
                          <Text style={styles.fabricChipText}>{item.fabric} ℹ</Text>
                        </Pressable>
                      )}
                    </View>
                  </View>
                  <View style={styles.productAction}>
                    <Text style={styles.productPrice}>
                      {typeof item.price === 'string' && item.price.startsWith('Rs')
                        ? item.price
                        : `Rs. ${Math.round(typeof item.price === 'number' ? item.price : parseFloat(String(item.price || 0))).toLocaleString()}`}
                    </Text>
                    <Pressable
                      style={styles.shopLink}
                      onPress={() => openShopUrl(item.shopUrl || getBrandShopUrl(item.brand, item.name))}
                    >
                      <Text style={styles.shopText}>Shop</Text>
                      <ArrowRight size={14} color={colors.accent.primary} />
                    </Pressable>
                  </View>
                </View>
              </Card>
            </Animated.View>
          ))
        )}
      </ScrollView>

      {/* Action Bar */}
      <Animated.View
        entering={FadeInUp.delay(500).duration(320).easing(Easing.out(Easing.cubic))}
        style={[styles.actionBar, { paddingBottom: insets.bottom + 16 }]}
      >
        <Button
          title="Try On"
          variant="outline"
          onPress={handleTryOn}
          icon={<UserFocus size={18} color={colors.accent.primary} />}
          style={styles.actionButton}
        />
        <Button
          title="Shop Look"
          variant="primary"
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            const firstMatch = productMatches[0];
            if (firstMatch?.shopUrl) {
              openShopUrl(firstMatch.shopUrl);
            } else {
              const firstItem = translation?.translatedItems?.[0] as any;
              openShopUrl(firstItem ? getBrandShopUrl(firstItem.brand, firstItem.name) : undefined);
            }
          }}
          icon={<ShoppingBag size={18} color={colors.text.inverse} />}
          style={styles.actionButton}
        />
        <Button
          title="Share"
          variant="outline"
          onPress={async () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            try {
              await Share.share({
                title: translation?.title || 'My Translated Look',
                message: `Check out this translated look: "${translation?.title}" — ${translation?.culturalContext || ''}${translation?.sourceImage ? '\n' + translation.sourceImage : ''}`,
              });
            } catch {
              Alert.alert('Could not share', 'Unable to open the share sheet on this device.');
            }
          }}
          icon={<ShareNetwork size={18} color={colors.accent.primary} />}
          style={styles.actionButton}
        />
      </Animated.View>

      {/* Fabric Info Modal */}
      <Modal
        visible={fabricModal !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setFabricModal(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setFabricModal(null)}>
          <View style={styles.fabricModalCard}>
            <Text style={styles.fabricModalTitle}>{fabricModal}</Text>
            {fabricModal && FABRIC_GUIDE[fabricModal] && (
              <>
                <Text style={styles.fabricModalDesc}>{FABRIC_GUIDE[fabricModal].desc}</Text>
                <View style={styles.fabricModalRow}>
                  <Text style={styles.fabricModalLabel}>Best season</Text>
                  <Text style={styles.fabricModalVal}>{FABRIC_GUIDE[fabricModal].season}</Text>
                </View>
                <View style={styles.fabricModalRow}>
                  <Text style={styles.fabricModalLabel}>Care</Text>
                  <Text style={styles.fabricModalVal}>{FABRIC_GUIDE[fabricModal].care}</Text>
                </View>
              </>
            )}
            <Pressable style={styles.fabricModalClose} onPress={() => setFabricModal(null)}>
              <Text style={styles.fabricModalCloseText}>Got it</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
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
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    ...typography.headlineMedium,
    color: colors.text.primary,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  whatsappIcon: {
    fontSize: 20,
  },
  saveButton: {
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
  errorText: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: 40,
  },
  sourcePreview: {
    width: '100%',
    height: 280,
    borderRadius: radius.xl,
    overflow: 'hidden',
    marginBottom: 16,
  },
  sourceImage: {
    width: '100%',
    height: '100%',
  },
  sourceOverlay: {
    position: 'absolute',
    bottom: 16,
    left: 16,
  },
  vibesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  contextCard: {
    marginBottom: 24,
    backgroundColor: colors.accent.muted,
  },
  contextHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  contextLabel: {
    ...typography.labelMedium,
    color: colors.accent.primary,
  },
  contextText: {
    ...typography.bodyMedium,
    color: colors.text.primary,
    lineHeight: 24,
  },
  sectionTitle: {
    ...typography.headlineLarge,
    color: colors.text.primary,
    marginBottom: 16,
  },
  productCard: {
    marginBottom: 12,
  },
  productContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorSwatch: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 14,
  },
  productInfo: {
    flex: 1,
    gap: 4,
  },
  productName: {
    ...typography.headlineMedium,
    color: colors.text.primary,
  },
  productBrand: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
  },
  productAction: {
    alignItems: 'flex-end',
    gap: 6,
  },
  productPrice: {
    ...typography.headlineLarge,
    color: colors.text.primary,
  },
  shopLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  shopText: {
    ...typography.labelLarge,
    color: colors.accent.primary,
  },
  actionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 16,
    backgroundColor: colors.bg.primary,
    borderTopWidth: 1,
    borderTopColor: colors.card.border,
    gap: 12,
  },
  actionButton: {
    flex: 1,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
  },
  fabricChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: colors.accent.muted,
    borderWidth: 1,
    borderColor: colors.accent.primary + '40',
  },
  fabricChipText: {
    ...typography.labelSmall,
    color: colors.accent.primary,
    fontSize: 11,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(74,73,71,0.5)',
    justifyContent: 'flex-end',
  },
  fabricModalCard: {
    backgroundColor: colors.bg.primary,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    gap: 12,
  },
  fabricModalTitle: {
    ...typography.headlineLarge,
    color: colors.text.primary,
  },
  fabricModalDesc: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    lineHeight: 22,
  },
  fabricModalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.card.border,
  },
  fabricModalLabel: {
    ...typography.labelMedium,
    color: colors.text.tertiary,
  },
  fabricModalVal: {
    ...typography.bodySmall,
    color: colors.text.primary,
    flex: 1,
    textAlign: 'right',
  },
  fabricModalClose: {
    marginTop: 8,
    backgroundColor: colors.accent.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  fabricModalCloseText: {
    ...typography.labelLarge,
    color: '#FFF',
  },
});
