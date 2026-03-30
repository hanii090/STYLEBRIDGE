// app/(tabs)/_layout.tsx - Zeba 5-tab layout: Home | Explore | Try On | AI | Profile
import React, { useEffect } from 'react';
import { Tabs, useRouter, usePathname } from 'expo-router';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { House, Heart, User, Compass, Sparkle, TShirt } from '../../icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../store/useStore';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// ── Tab definitions ──────────────────────────────────────────────────────────

type TabItem = {
  name: string;
  label: string;
  icon: typeof House;
  path: string;
};

const TABS: TabItem[] = [
  { name: 'index',    label: 'Home',     icon: House,    path: '/' },
  { name: 'explore',  label: 'Explore',  icon: Compass,  path: '/explore' },
  { name: 'tryon',    label: 'Try On',   icon: TShirt,   path: '/tryon' },
  { name: 'ai',       label: 'AI',       icon: Sparkle,  path: '/ai' },
  { name: 'profile',  label: 'Profile',  icon: User,     path: '/profile' },
];

// ── Auth guard ───────────────────────────────────────────────────────────────

function TabAuthGuard() {
  const router = useRouter();
  const { isAuthenticated } = useStore();
  useEffect(() => {
    if (!isAuthenticated) {
      // Small delay so layout mounts before navigation
      const t = setTimeout(() => router.replace('/auth/login' as any), 50);
      return () => clearTimeout(t);
    }
  }, [isAuthenticated]);
  return null;
}

// ── Custom tab bar ──────────────────────────────────────────────────────────

function CustomTabBar() {
  const insets = useSafeAreaInsets();
  const router  = useRouter();
  const pathname = usePathname();

  const isActive = (path: string) => {
    if (path === '/') return pathname === '/' || pathname === '/index';
    if (path === '/tryon') return pathname === '/tryon' || pathname.startsWith('/tryon/');
    return pathname.startsWith(path);
  };

  return (
    <View style={[styles.tabBarWrapper, { paddingBottom: insets.bottom }]}>
      <View style={styles.tabBar} accessibilityRole="tablist">
        {TABS.map((tab) => {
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
  );
}

function TabPill({ tab, active, onPress }: { tab: TabItem; active: boolean; onPress: () => void }) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  React.useEffect(() => {
    scale.value = withSpring(active ? 1.08 : 1, { damping: 14, stiffness: 180, mass: 0.6 });
  }, [active]);

  const Icon = tab.icon;

  return (
    <AnimatedPressable
      style={[styles.tabItem, animStyle]}
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={tab.label}
      accessibilityState={{ selected: active }}
    >
      {active && <View style={styles.activePill} />}
      <Icon
        size={22}
        color={active ? colors.accent.primary : colors.text.tertiary}
        weight={active ? 'fill' : 'regular'}
      />
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{tab.label}</Text>
    </AnimatedPressable>
  );
}

// ── Layout ──────────────────────────────────────────────────────────────────

export default function TabLayout() {
  return (
    <>
      <TabAuthGuard />
      <Tabs
        tabBar={() => <CustomTabBar />}
        screenOptions={{ headerShown: false }}
      >
        <Tabs.Screen name="index"    options={{ title: 'Home' }} />
        <Tabs.Screen name="explore"  options={{ title: 'Explore' }} />
        <Tabs.Screen name="tryon"    options={{ title: 'Try On' }} />
        <Tabs.Screen name="ai"       options={{ title: 'AI' }} />
        <Tabs.Screen name="profile"  options={{ title: 'Profile' }} />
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
    paddingHorizontal: 24,
    paddingTop: 8,
    backgroundColor: 'transparent',
  },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg.primary + 'F5',
    borderRadius: radius['2xl'],
    paddingHorizontal: 4,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 16,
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
    width: 20,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors.accent.primary,
  },
  tabLabel: {
    fontSize: 10,
    fontFamily: 'DMSans_500Medium',
    color: colors.text.tertiary,
    letterSpacing: 0.2,
  },
  tabLabelActive: {
    color: colors.accent.primary,
    fontFamily: 'DMSans_600SemiBold',
  },
});
