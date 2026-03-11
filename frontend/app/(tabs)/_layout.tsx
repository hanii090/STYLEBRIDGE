// app/(tabs)/_layout.tsx - Custom floating pill tab bar
import React from 'react';
import { Tabs } from 'expo-router';
import { View, Text, StyleSheet, Pressable, Modal, Alert } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import {
  House,
  Compass,
  CoatHanger,
  User,
  Plus,
  ChatCircleDots,
  Camera,
  GalleryIcon,
} from '../../icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, usePathname } from 'expo-router';
import { pickFromGallery, pickFromCamera, isImageError } from '../../services/imageUtils';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// ── Upload FAB modal ────────────────────────────────────────────────────────

function UploadModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const router = useRouter();

  const pickImage = async (source: 'gallery' | 'camera') => {
    onClose();
    await new Promise(r => setTimeout(r, 500));
    const result = source === 'gallery' ? await pickFromGallery() : await pickFromCamera();
    if (isImageError(result)) {
      if (result.code !== 'CANCELLED') Alert.alert('Upload failed', result.message);
      return;
    }
    router.push({ pathname: '/translate/analyzing', params: { imageBase64: result.base64 } });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Animated.View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Add an outfit photo</Text>
          <Pressable style={styles.modalOption} onPress={() => pickImage('camera')}>
            <View style={styles.modalOptionIcon}>
              <Camera size={22} color={colors.accent.primary} weight="fill" />
            </View>
            <View>
              <Text style={styles.modalOptionTitle}>Take a Photo</Text>
              <Text style={styles.modalOptionSub}>Open camera now</Text>
            </View>
          </Pressable>
          <Pressable style={styles.modalOption} onPress={() => pickImage('gallery')}>
            <View style={styles.modalOptionIcon}>
              <GalleryIcon size={22} color={colors.accent.primary} />
            </View>
            <View>
              <Text style={styles.modalOptionTitle}>Choose from Gallery</Text>
              <Text style={styles.modalOptionSub}>Pick from your camera roll</Text>
            </View>
          </Pressable>
          <Pressable style={styles.modalCancel} onPress={onClose}>
            <Text style={styles.modalCancelText}>Cancel</Text>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

// ── Custom tab bar ──────────────────────────────────────────────────────────

type TabItem = {
  name: string;
  label: string;
  icon: typeof House;
  path: string;
};

const TABS: TabItem[] = [
  { name: 'index', label: 'Home', icon: House, path: '/' },
  { name: 'explore', label: 'Explore', icon: Compass, path: '/explore' },
  { name: 'wardrobe', label: 'Closet', icon: CoatHanger, path: '/wardrobe' },
  { name: 'profile', label: 'Profile', icon: User, path: '/profile' },
];

function CustomTabBar() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const [showUpload, setShowUpload] = React.useState(false);
  const fabScale = useSharedValue(1);

  const fabStyle = useAnimatedStyle(() => ({ transform: [{ scale: fabScale.value }] }));

  const handleFAB = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    fabScale.value = withSpring(0.88, { damping: 14, stiffness: 220 });
    setTimeout(() => { fabScale.value = withSpring(1, { damping: 14, stiffness: 220 }); }, 120);
    setShowUpload(true);
  };

  const isActive = (path: string) => {
    if (path === '/') return pathname === '/' || pathname === '/index';
    return pathname.startsWith(path);
  };

  return (
    <>
      <UploadModal visible={showUpload} onClose={() => setShowUpload(false)} />
      <View style={[styles.tabBarWrapper, { paddingBottom: insets.bottom }]}>
        <View style={styles.tabBar}>
          {/* Left two tabs */}
          {TABS.slice(0, 2).map((tab) => {
            const active = isActive(tab.path);
            return (
              <TabPill
                key={tab.name}
                tab={tab}
                active={active}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push(tab.path as any);
                }}
              />
            );
          })}

          {/* Center FAB */}
          <AnimatedPressable onPress={handleFAB} style={[styles.fab, fabStyle]}>
            <Plus size={26} color="#FFF" weight="bold" />
          </AnimatedPressable>

          {/* Right two tabs */}
          {TABS.slice(2).map((tab) => {
            const active = isActive(tab.path);
            return (
              <TabPill
                key={tab.name}
                tab={tab}
                active={active}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push(tab.path as any);
                }}
              />
            );
          })}
        </View>
      </View>

      {/* Chat FAB */}
      <ChatFAB bottomOffset={insets.bottom + 84} />
    </>
  );
}

function TabPill({ tab, active, onPress }: { tab: TabItem; active: boolean; onPress: () => void }) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  React.useEffect(() => {
    scale.value = withSpring(active ? 1.08 : 1, { damping: 14, stiffness: 220, mass: 0.7 });
  }, [active]);

  const Icon = tab.icon;

  return (
    <AnimatedPressable
      style={[styles.tabItem, animStyle]}
      onPress={onPress}
    >
      {active && <View style={styles.activePill} />}
      <Icon size={22} color={active ? colors.accent.primary : colors.text.tertiary} weight={active ? 'fill' : 'regular'} />
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{tab.label}</Text>
    </AnimatedPressable>
  );
}

function ChatFAB({ bottomOffset }: { bottomOffset: number }) {
  const router = useRouter();
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      style={[styles.chatFab, { bottom: bottomOffset }, animStyle]}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        scale.value = withSpring(0.88, { damping: 14, stiffness: 220 });
        setTimeout(() => { scale.value = withSpring(1, { damping: 14, stiffness: 220 }); }, 120);
        router.push('/chat');
      }}
    >
      <ChatCircleDots size={22} color="#FFF" weight="fill" />
    </AnimatedPressable>
  );
}

// ── Layout ──────────────────────────────────────────────────────────────────

export default function TabLayout() {
  return (
    <>
      <Tabs
        tabBar={() => <CustomTabBar />}
        screenOptions={{
          headerShown: false,
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Home' }} />
        <Tabs.Screen name="explore" options={{ title: 'Explore' }} />
        <Tabs.Screen name="upload" options={{ href: null }} />
        <Tabs.Screen name="wardrobe" options={{ title: 'Closet' }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      </Tabs>
    </>
  );
}

// ── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  tabBarWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 8,
    backgroundColor: 'transparent',
  },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg.primary,
    borderRadius: radius.xl + 4,
    paddingHorizontal: 8,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 12,
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 3,
    position: 'relative',
  },
  activePill: {
    position: 'absolute',
    top: -6,
    width: 32,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.accent.primary,
  },
  tabLabel: {
    ...typography.labelSmall,
    color: colors.text.tertiary,
    fontSize: 10,
  },
  tabLabelActive: {
    color: colors.accent.primary,
  },
  fab: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.accent.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 4,
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 8,
  },
  chatFab: {
    position: 'absolute',
    right: 20,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.accent.secondary || '#8B6C52',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 999,
  },
  // Upload modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(30,25,20,0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.bg.primary,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingBottom: 40,
    gap: 4,
  },
  modalTitle: {
    ...typography.headlineLarge,
    color: colors.text.primary,
    marginBottom: 16,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: radius.lg,
    backgroundColor: colors.bg.secondary,
    marginBottom: 10,
  },
  modalOptionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.accent.muted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOptionTitle: { ...typography.headlineSmall, color: colors.text.primary },
  modalOptionSub: { ...typography.bodySmall, color: colors.text.tertiary, marginTop: 2 },
  modalCancel: { alignItems: 'center', paddingVertical: 14, marginTop: 4 },
  modalCancelText: { ...typography.bodyMedium, color: colors.text.secondary },
});
