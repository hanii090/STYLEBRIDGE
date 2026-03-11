// components/wardrobe/AddItemFlow.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  ScrollView,
  Modal,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  SlideInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import {
  Camera,
  GalleryIcon as ImageIcon,
  X,
  Check,
  Sparkle,
  Tag,
} from '../../icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius, spacing } from '../../theme/spacing';
import { GlassCard, GlassButton, GlassChip, ShimmerLoader } from '../ui';
import { springs } from '../../animations/springs';
import type { WardrobeItem } from '../../store/useStore';

interface ExtractedMetadata {
  name: string;
  category: string;
  subcategory: string;
  primary_color: string;
  color_name: string;
  pattern: string;
  fabric: string;
  formality: number;
  brand: string;
  tags: string[];
}

interface AddItemFlowProps {
  visible: boolean;
  onClose: () => void;
  onSave: (item: Omit<WardrobeItem, 'id'>) => void;
}

const CATEGORIES = ['Tops', 'Bottoms', 'Outerwear', 'Shoes', 'Accessories'];
const PATTERNS = ['Solid', 'Striped', 'Floral', 'Plaid', 'Geometric', 'Embroidered', 'Print'];
const FABRICS = ['Cotton', 'Denim', 'Silk', 'Wool', 'Linen', 'Chiffon', 'Synthetic', 'Lawn'];
const FORMALITY_LABELS = ['', 'Very Casual', 'Casual', 'Smart Casual', 'Formal', 'Very Formal'];

export const AddItemFlow: React.FC<AddItemFlowProps> = ({ visible, onClose, onSave }) => {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<'pick' | 'analyzing' | 'confirm'>('pick');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<ExtractedMetadata>({
    name: '',
    category: 'Tops',
    subcategory: '',
    primary_color: '#B17457',
    color_name: 'Terracotta',
    pattern: 'Solid',
    fabric: 'Cotton',
    formality: 3,
    brand: '',
    tags: [],
  });
  const [isWishlist, setIsWishlist] = useState(false);

  const confirmScale = useSharedValue(0);
  const confirmStyle = useAnimatedStyle(() => ({
    transform: [{ scale: confirmScale.value }],
  }));

  const pickFromCamera = async () => {
    console.log('[AddItemFlow] Camera button pressed');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    console.log('[AddItemFlow] Camera permission status:', status);
    if (status !== 'granted') {
      Alert.alert('Camera Access Needed', 'Please allow camera access in Settings to take photos.', [{ text: 'OK' }]);
      return;
    }
    console.log('[AddItemFlow] Launching camera...');
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: 'images',
        quality: 0.8,
        base64: true,
        allowsEditing: true,
        aspect: [3, 4],
      });
      console.log('[AddItemFlow] Camera result canceled:', result.canceled);
      if (!result.canceled && result.assets[0]) {
        handleImageSelected(result.assets[0].uri, result.assets[0].base64 || null);
      }
    } catch (err) {
      console.error('[AddItemFlow] Camera error:', err);
      Alert.alert('Camera Error', 'Could not open camera. Please try again.');
    }
  };

  const pickFromLibrary = async () => {
    console.log('[AddItemFlow] Gallery button pressed');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    console.log('[AddItemFlow] Gallery permission status:', status);
    if (status !== 'granted') {
      Alert.alert('Photo Library Access Needed', 'Please allow photo library access in Settings.', [{ text: 'OK' }]);
      return;
    }
    console.log('[AddItemFlow] Launching image library...');
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        quality: 0.8,
        base64: true,
        allowsEditing: true,
        aspect: [3, 4],
      });
      console.log('[AddItemFlow] Gallery result canceled:', result.canceled);
      if (!result.canceled && result.assets[0]) {
        handleImageSelected(result.assets[0].uri, result.assets[0].base64 || null);
      }
    } catch (err) {
      console.error('[AddItemFlow] Gallery error:', err);
      Alert.alert('Gallery Error', 'Could not open photo library. Please try again.');
    }
  };

  const handleImageSelected = async (uri: string, base64: string | null) => {
    setImageUri(uri);
    setImageBase64(base64);
    setStep('analyzing');

    try {
      const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';
      const response = await fetch(`${BACKEND_URL}/api/wardrobe/extract-metadata`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image_base64: base64 }),
      });
      const data = await response.json();
      if (data.success && data.metadata) {
        setMetadata(data.metadata);
      }
    } catch {
      // Keep defaults if AI extraction fails
    }

    setStep('confirm');
    confirmScale.value = withSpring(1, springs.bouncy);
  };

  const handleSave = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onSave({
      name: metadata.name || `${metadata.color_name} ${metadata.subcategory || metadata.category}`,
      category: metadata.category,
      subcategory: metadata.subcategory,
      color: metadata.primary_color,
      primary_color: metadata.primary_color,
      color_name: metadata.color_name,
      pattern: metadata.pattern,
      fabric: metadata.fabric,
      formality: metadata.formality,
      brand: metadata.brand,
      tags: metadata.tags,
      is_wishlist: isWishlist,
      wear_count: 0,
      image: imageUri || undefined,
    });
    handleClose();
  };

  const handleClose = () => {
    setStep('pick');
    setImageUri(null);
    setImageBase64(null);
    confirmScale.value = 0;
    onClose();
  };

  const updateMeta = (key: keyof ExtractedMetadata, value: string | number | string[]) => {
    setMetadata((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={handleClose} />

        <Animated.View entering={SlideInDown.duration(320).easing(Easing.out(Easing.cubic))} style={styles.sheet}>
          {/* Handle */}
          <View style={styles.handle} />

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Add to Closet</Text>
            <Pressable onPress={handleClose} style={styles.closeBtn}>
              <X size={20} color={colors.text.secondary} />
            </Pressable>
          </View>

          {/* STEP: Pick source */}
          {step === 'pick' && (
            <Animated.View entering={FadeIn} style={styles.pickContainer}>
              <Text style={styles.subtitle}>How would you like to add this item?</Text>
              <View style={styles.pickRow}>
                <GlassCard style={styles.pickCard} onPress={pickFromCamera}>
                  <Camera size={32} color={colors.accent.primary} weight="duotone" />
                  <Text style={styles.pickLabel}>Camera</Text>
                  <Text style={styles.pickHint}>Take a photo</Text>
                </GlassCard>
                <GlassCard style={styles.pickCard} onPress={pickFromLibrary}>
                  <ImageIcon size={32} color={colors.accent.primary} weight="duotone" />
                  <Text style={styles.pickLabel}>Library</Text>
                  <Text style={styles.pickHint}>From your photos</Text>
                </GlassCard>
              </View>
            </Animated.View>
          )}

          {/* STEP: Analyzing */}
          {step === 'analyzing' && (
            <Animated.View entering={FadeIn} style={styles.analyzingContainer}>
              {imageUri && (
                <Image source={{ uri: imageUri }} style={styles.analyzePreview} resizeMode="cover" />
              )}
              <View style={styles.analyzingText}>
                <ActivityIndicator color={colors.accent.primary} size="small" />
                <Text style={styles.analyzingLabel}>AI is analysing your item...</Text>
              </View>
              <View style={styles.shimmerGroup}>
                <ShimmerLoader height={16} style={{ marginBottom: 8 }} />
                <ShimmerLoader height={16} width="70%" style={{ marginBottom: 8 }} />
                <ShimmerLoader height={16} width="50%" />
              </View>
            </Animated.View>
          )}

          {/* STEP: Confirm metadata */}
          {step === 'confirm' && (
            <Animated.View style={confirmStyle}>
              <ScrollView
                style={styles.confirmScroll}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.confirmContent}
              >
                {/* Image preview */}
                <Animated.View entering={FadeInDown.delay(50).duration(320).easing(Easing.out(Easing.cubic))} style={styles.previewRow}>
                  {imageUri && (
                    <Image source={{ uri: imageUri }} style={styles.confirmImage} resizeMode="cover" />
                  )}
                  <View style={styles.previewInfo}>
                    <View style={[styles.colorSwatch, { backgroundColor: metadata.primary_color }]} />
                    <Text style={styles.colorName}>{metadata.color_name}</Text>
                    <Text style={styles.aiLabel}>
                      <Sparkle size={10} color={colors.accent.primary} /> AI detected
                    </Text>
                  </View>
                </Animated.View>

                {/* Category chips */}
                <Animated.View entering={FadeInDown.delay(100).duration(320).easing(Easing.out(Easing.cubic))}>
                  <Text style={styles.fieldLabel}>Category</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                    {CATEGORIES.map((cat) => (
                      <GlassChip
                        key={cat}
                        label={cat}
                        size="small"
                        selected={metadata.category === cat}
                        onPress={() => updateMeta('category', cat)}
                      />
                    ))}
                  </ScrollView>
                </Animated.View>

                {/* Pattern chips */}
                <Animated.View entering={FadeInDown.delay(150).duration(320).easing(Easing.out(Easing.cubic))}>
                  <Text style={styles.fieldLabel}>Pattern</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                    {PATTERNS.map((p) => (
                      <GlassChip
                        key={p}
                        label={p}
                        size="small"
                        selected={metadata.pattern === p}
                        onPress={() => updateMeta('pattern', p)}
                      />
                    ))}
                  </ScrollView>
                </Animated.View>

                {/* Fabric chips */}
                <Animated.View entering={FadeInDown.delay(200).duration(320).easing(Easing.out(Easing.cubic))}>
                  <Text style={styles.fieldLabel}>Fabric</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                    {FABRICS.map((f) => (
                      <GlassChip
                        key={f}
                        label={f}
                        size="small"
                        selected={metadata.fabric === f}
                        onPress={() => updateMeta('fabric', f)}
                      />
                    ))}
                  </ScrollView>
                </Animated.View>

                {/* Formality */}
                <Animated.View entering={FadeInDown.delay(250).duration(320).easing(Easing.out(Easing.cubic))}>
                  <Text style={styles.fieldLabel}>Formality — {FORMALITY_LABELS[metadata.formality]}</Text>
                  <View style={styles.formalityRow}>
                    {[1, 2, 3, 4, 5].map((level) => (
                      <Pressable
                        key={level}
                        style={[
                          styles.formalityDot,
                          metadata.formality >= level && styles.formalityDotActive,
                        ]}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          updateMeta('formality', level);
                        }}
                      />
                    ))}
                  </View>
                </Animated.View>

                {/* Wishlist toggle */}
                <Animated.View entering={FadeInDown.delay(300).duration(320).easing(Easing.out(Easing.cubic))}>
                  <GlassChip
                    label={isWishlist ? 'On Wishlist (will buy)' : 'Add to Wishlist'}
                    icon={<Tag size={14} color={isWishlist ? colors.metallic.gold : colors.text.tertiary} />}
                    selected={isWishlist}
                    variant="gold"
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setIsWishlist(!isWishlist);
                    }}
                    style={styles.wishlistChip}
                  />
                </Animated.View>
              </ScrollView>

              {/* Save button */}
              <Animated.View entering={FadeInUp.delay(200).duration(320).easing(Easing.out(Easing.cubic))} style={[styles.saveBar, { paddingBottom: insets.bottom + 12 }]}>
                <GlassButton
                  title="Save to Closet"
                  onPress={handleSave}
                  variant="primary"
                  icon={<Check size={18} color="#FFF" weight="bold" />}
                />
              </Animated.View>
            </Animated.View>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(74,73,71,0.5)',
  },
  sheet: {
    backgroundColor: colors.bg.primary,
    borderTopLeftRadius: radius['2xl'],
    borderTopRightRadius: radius['2xl'],
    maxHeight: '90%',
    paddingBottom: 40,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.neutral.sand,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.card.border,
  },
  title: {
    ...typography.headlineLarge,
    color: colors.text.primary,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.bg.tertiary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  subtitle: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  pickContainer: {
    padding: 20,
    alignItems: 'center',
  },
  pickRow: {
    flexDirection: 'row',
    gap: 12,
  },
  pickCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 28,
    gap: 8,
  },
  pickLabel: {
    ...typography.headlineSmall,
    color: colors.text.primary,
  },
  pickHint: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
  },
  analyzingContainer: {
    padding: 20,
    alignItems: 'center',
    gap: 16,
  },
  analyzePreview: {
    width: 120,
    height: 160,
    borderRadius: radius.xl,
  },
  analyzingText: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  analyzingLabel: {
    ...typography.bodyMedium,
    color: colors.text.secondary,
  },
  shimmerGroup: {
    width: '100%',
  },
  confirmScroll: {
    maxHeight: 500,
  },
  confirmContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 20,
  },
  previewRow: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
  },
  confirmImage: {
    width: 80,
    height: 100,
    borderRadius: radius.lg,
  },
  previewInfo: {
    flex: 1,
    gap: 6,
  },
  colorSwatch: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  colorName: {
    ...typography.headlineSmall,
    color: colors.text.primary,
  },
  aiLabel: {
    ...typography.bodySmall,
    color: colors.accent.primary,
  },
  fieldLabel: {
    ...typography.labelMedium,
    color: colors.text.tertiary,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
  },
  formalityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  formalityDot: {
    width: 36,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.neutral.sand,
  },
  formalityDotActive: {
    backgroundColor: colors.accent.primary,
  },
  wishlistChip: {
    alignSelf: 'flex-start',
  },
  saveBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
});
