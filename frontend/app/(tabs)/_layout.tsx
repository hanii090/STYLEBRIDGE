// app/(tabs)/_layout.tsx - Tab navigator with glass tab bar
import React from 'react';
import { Tabs } from 'expo-router';
import { View, StyleSheet, Pressable, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import {
  Translate,
  Compass,
  TShirt,
  UserCircle,
  Plus,
} from 'phosphor-react-native';
import { colors } from '../../theme/colors';
import { springs } from '../../animations/springs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useStore } from '../../store/useStore';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function TabBarIcon({
  icon: Icon,
  focused,
  color,
}: {
  icon: typeof Translate;
  focused: boolean;
  color: string;
}) {
  const scale = useSharedValue(1);

  React.useEffect(() => {
    scale.value = withSpring(focused ? 1.15 : 1, springs.stiff);
  }, [focused]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Icon
        size={24}
        color={color}
        weight={focused ? 'fill' : 'regular'}
      />
    </Animated.View>
  );
}

function CenterFAB() {
  const router = useRouter();
  const { setCurrentTranslation, setIsAnalyzing } = useStore();
  const scale = useSharedValue(1);
  const rotation = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { rotate: `${rotation.value}deg` },
    ],
  }));

  const handlePress = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    scale.value = withSpring(0.9, springs.snappy);
    rotation.value = withSpring(45, springs.bouncy);
    
    setTimeout(() => {
      scale.value = withSpring(1, springs.smooth);
      rotation.value = withSpring(0, springs.smooth);
    }, 200);

    // Open image picker
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      // Navigate to analyzing screen with the image
      router.push({
        pathname: '/translate/analyzing',
        params: { imageBase64: result.assets[0].base64 },
      });
    }
  };

  return (
    <AnimatedPressable onPress={handlePress} style={[styles.fabContainer, animatedStyle]}>
      <LinearGradient
        colors={[colors.accent.gradient1, colors.accent.gradient2]}
        style={styles.fabGradient}
      >
        <Plus size={28} color="#FFF" weight="bold" />
      </LinearGradient>
    </AnimatedPressable>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 85 + insets.bottom,
          backgroundColor: 'rgba(10, 10, 15, 0.85)',
          borderTopWidth: 1,
          borderTopColor: 'rgba(255, 255, 255, 0.06)',
          paddingTop: 8,
        },
        tabBarActiveTintColor: colors.accent.primary,
        tabBarInactiveTintColor: colors.text.tertiary,
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '500',
          marginTop: 4,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Translate',
          tabBarIcon: ({ focused, color }) => (
            <TabBarIcon icon={Translate} focused={focused} color={color} />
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
          title: 'Wardrobe',
          tabBarIcon: ({ focused, color }) => (
            <TabBarIcon icon={TShirt} focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused, color }) => (
            <TabBarIcon icon={UserCircle} focused={focused} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  fabContainer: {
    position: 'absolute',
    top: -20,
    alignSelf: 'center',
    width: 56,
    height: 56,
    borderRadius: 28,
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  fabGradient: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
