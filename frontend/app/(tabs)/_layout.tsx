// app/(tabs)/_layout.tsx - Clean tab navigator
import React from 'react';
import { Tabs } from 'expo-router';
import { View, StyleSheet, Pressable } from 'react-native';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Modal, Alert } from 'react-native';
import { pickFromGallery, pickFromCamera, isImageError } from '../../services/imageUtils';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function TabBarIcon({
  icon: Icon,
  focused,
  color,
}: {
  icon: typeof House;
  focused: boolean;
  color: string;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  React.useEffect(() => {
    if (focused) {
      scale.value = withSpring(1.12, { damping: 14, stiffness: 220, mass: 0.7 });
    } else {
      scale.value = withSpring(1, { damping: 18, stiffness: 200 });
    }
  }, [focused]);

  return (
    <Animated.View style={animStyle}>
      <Icon size={24} color={color} weight={focused ? 'fill' : 'regular'} />
    </Animated.View>
  );
}

function CenterFAB() {
  const router = useRouter();
  const scale = useSharedValue(1);
  const [showModal, setShowModal] = React.useState(false);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    scale.value = withSpring(0.9, { damping: 15, stiffness: 200 });
    setTimeout(() => { scale.value = withSpring(1, { damping: 15, stiffness: 200 }); }, 100);
    setShowModal(true);
  };

  const pickImage = async (source: 'gallery' | 'camera') => {
    setShowModal(false);
    await new Promise(r => setTimeout(r, 200));
    const result = source === 'gallery' ? await pickFromGallery() : await pickFromCamera();
    if (isImageError(result)) {
      if (result.code !== 'CANCELLED') Alert.alert('Upload failed', result.message);
      return;
    }
    router.push({ pathname: '/translate/analyzing', params: { imageBase64: result.base64 } });
  };

  return (
    <>
      <AnimatedPressable onPress={handlePress} style={[styles.fabContainer, animatedStyle]}>
        <View style={styles.fabInner}>
          <Plus size={24} color={colors.text.inverse} weight="bold" />
        </View>
      </AnimatedPressable>
      <Modal visible={showModal} transparent animationType="fade" onRequestClose={() => setShowModal(false)}>
        <Pressable style={styles.fabModalBackdrop} onPress={() => setShowModal(false)}>
          <View style={styles.fabModalCard}>
            <Pressable style={styles.fabModalOption} onPress={() => pickImage('camera')}>
              <Camera size={20} color={colors.accent.primary} weight="fill" />
              <View style={styles.fabModalOptionText}>
                <View><View/></View>
              </View>
            </Pressable>
            <Pressable style={styles.fabModalOption} onPress={() => pickImage('gallery')}>
              <GalleryIcon size={20} color={colors.accent.primary} />
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

function ChatFAB() {
  const router = useRouter();
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  return (
    <AnimatedPressable
      style={[styles.chatFab, animatedStyle]}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        scale.value = withSpring(0.88, { damping: 15, stiffness: 200 });
        setTimeout(() => { scale.value = withSpring(1, { damping: 15, stiffness: 200 }); }, 100);
        router.push('/chat');
      }}
    >
      <ChatCircleDots size={22} color="#FFF" weight="fill" />
    </AnimatedPressable>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <>
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 80 + insets.bottom,
          backgroundColor: colors.bg.primary,
          borderTopWidth: 1,
          borderTopColor: colors.card.border,
          paddingTop: 8,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarActiveTintColor: colors.accent.primary,
        tabBarInactiveTintColor: colors.text.tertiary,
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontFamily: 'DMSans_500Medium',
          fontSize: 11,
          fontWeight: '500',
          marginTop: 4,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused, color }) => (
            <TabBarIcon icon={House} focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Explore',
          tabBarIcon: ({ focused, color }) => (
            <TabBarIcon icon={Compass} focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="upload"
        options={{
          title: '',
          tabBarIcon: () => <CenterFAB />,
          tabBarButton: () => <CenterFAB />,
        }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
          },
        }}
      />
      <Tabs.Screen
        name="wardrobe"
        options={{
          title: 'Closet',
          tabBarIcon: ({ focused, color }) => (
            <TabBarIcon icon={CoatHanger} focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused, color }) => (
            <TabBarIcon icon={User} focused={focused} color={color} />
          ),
        }}
      />
    </Tabs>
    <ChatFAB />
    </>
  );
}

const styles = StyleSheet.create({
  chatFab: {
    position: 'absolute',
    right: 20,
    bottom: 100,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.accent.secondary || colors.text.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 999,
  },
  fabContainer: {
    position: 'absolute',
    top: -24,
    alignSelf: 'center',
  },
  fabInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accent.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  fabModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(74,73,71,0.5)',
    justifyContent: 'flex-end',
  },
  fabModalCard: {
    backgroundColor: colors.bg.primary,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingBottom: 48,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  fabModalOption: {
    alignItems: 'center',
    gap: 8,
    padding: 20,
    borderRadius: 16,
    backgroundColor: colors.bg.secondary,
    flex: 1,
    marginHorizontal: 6,
  },
  fabModalOptionText: {
    flex: 1,
  },
});
