// app/(tabs)/profile.tsx - Profile screen
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  UserCircle,
  Sliders,
  Bell,
  Crown,
  Info,
  SignOut,
  CaretRight,
  Heart,
  ImageSquare,
} from 'phosphor-react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, radius } from '../../theme/spacing';
import { GlassCard, DirectionTag } from '../../components/ui';
import { useStore } from '../../store/useStore';

const settingsItems = [
  {
    id: 'preferences',
    icon: Sliders,
    title: 'Style Preferences',
    subtitle: 'Manage your style choices',
  },
  {
    id: 'notifications',
    icon: Bell,
    title: 'Notifications',
    subtitle: 'Push notifications & alerts',
  },
  {
    id: 'subscription',
    icon: Crown,
    title: 'Subscription',
    subtitle: 'Free Plan',
    badge: 'FREE',
  },
  {
    id: 'about',
    icon: Info,
    title: 'About Style Bridge',
    subtitle: 'Version 1.0.0',
  },
];

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { userProfile, savedTranslations, recentTranslations, wardrobeItems, setHasCompletedOnboarding } = useStore();

  const handleSettingPress = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (id === 'subscription') {
      router.push('/subscription');
    }
  };

  const handleSignOut = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setHasCompletedOnboarding(false);
    router.replace('/');
  };

  const stats = [
    { label: 'Translations', value: recentTranslations.length || 23 },
    { label: 'Saved', value: savedTranslations.length || 12 },
    { label: 'Wardrobe', value: wardrobeItems.length || 8 },
  ];

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[colors.bg.gradient1, colors.bg.gradient2]}
        style={StyleSheet.absoluteFillObject}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 16, paddingBottom: 120 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Header */}
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <GlassCard style={styles.profileCard}>
            <View style={styles.avatarContainer}>
              <LinearGradient
                colors={[colors.metallic.gold, colors.metallic.bronze]}
                style={styles.avatarBorder}
              >
                <View style={styles.avatarInner}>
                  <UserCircle size={48} color={colors.text.primary} weight="duotone" />
                </View>
              </LinearGradient>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>
                {userProfile?.name || 'Style Explorer'}
              </Text>
              <Text style={styles.memberSince}>
                Member since {new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
              </Text>
            </View>
          </GlassCard>
        </Animated.View>

        {/* Stats */}
        <Animated.View entering={FadeInDown.delay(150).springify()} style={styles.statsContainer}>
          {stats.map((stat, index) => (
            <View key={stat.label} style={styles.statItem}>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </Animated.View>

        {/* Saved Looks */}
        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Saved Looks</Text>
            <Heart size={16} color={colors.accent.primary} weight="fill" />
          </View>
          
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.savedScroll}
          >
            {(savedTranslations.length > 0 ? savedTranslations : [
              { id: 's1', title: 'Festive Fusion', direction: 'fusion' as const },
              { id: 's2', title: 'Office Chic', direction: 'desiToWestern' as const },
              { id: 's3', title: 'Casual Desi', direction: 'westernToDesi' as const },
            ]).slice(0, 5).map((item, index) => (
              <Pressable
                key={item.id}
                style={styles.savedCard}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push(`/translate/${item.id}`);
                }}
              >
                <View style={styles.savedImagePlaceholder}>
                  <ImageSquare size={24} color={colors.text.tertiary} weight="thin" />
                </View>
                <View style={styles.savedOverlay}>
                  <DirectionTag direction={item.direction} size="small" />
                  <Text style={styles.savedTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </Animated.View>

        {/* Settings */}
        <Animated.View entering={FadeInDown.delay(300).springify()}>
          <Text style={[styles.sectionTitle, styles.settingsTitle]}>Settings</Text>
          
          {settingsItems.map((item, index) => (
            <Animated.View
              key={item.id}
              entering={FadeInDown.delay(350 + index * 50).springify()}
            >
              <Pressable
                style={styles.settingItem}
                onPress={() => handleSettingPress(item.id)}
              >
                <View style={styles.settingIcon}>
                  <item.icon size={22} color={colors.metallic.gold} weight="duotone" />
                </View>
                <View style={styles.settingContent}>
                  <Text style={styles.settingTitle}>{item.title}</Text>
                  <Text style={styles.settingSubtitle}>{item.subtitle}</Text>
                </View>
                {item.badge && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{item.badge}</Text>
                  </View>
                )}
                <CaretRight size={18} color={colors.text.tertiary} />
              </Pressable>
            </Animated.View>
          ))}
          
          {/* Sign Out */}
          <Animated.View entering={FadeInDown.delay(550).springify()}>
            <Pressable style={styles.signOutButton} onPress={handleSignOut}>
              <SignOut size={20} color={colors.semantic.error} weight="bold" />
              <Text style={styles.signOutText}>Sign Out</Text>
            </Pressable>
          </Animated.View>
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
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarContainer: {
    marginRight: 16,
  },
  avatarBorder: {
    width: 72,
    height: 72,
    borderRadius: 36,
    padding: 3,
  },
  avatarInner: {
    flex: 1,
    borderRadius: 33,
    backgroundColor: colors.bg.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    ...typography.headlineLarge,
    color: colors.text.primary,
    marginBottom: 4,
  },
  memberSince: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 32,
  },
  statItem: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.glass.bg,
    borderRadius: radius.lg,
    minWidth: 90,
    borderWidth: 1,
    borderColor: colors.glass.border,
  },
  statValue: {
    ...typography.displaySmall,
    color: colors.text.primary,
  },
  statLabel: {
    ...typography.labelSmall,
    color: colors.text.tertiary,
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    ...typography.labelMedium,
    color: colors.text.tertiary,
  },
  savedScroll: {
    gap: 12,
    paddingRight: 20,
    marginBottom: 32,
  },
  savedCard: {
    width: 140,
    height: 180,
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: colors.bg.tertiary,
  },
  savedImagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.bg.secondary,
  },
  savedOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 10,
    backgroundColor: 'rgba(10, 10, 15, 0.8)',
    gap: 4,
  },
  savedTitle: {
    ...typography.bodySmall,
    color: colors.text.primary,
  },
  settingsTitle: {
    marginBottom: 16,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.04)',
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.glass.bg,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    ...typography.headlineSmall,
    color: colors.text.primary,
    marginBottom: 2,
  },
  settingSubtitle: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: colors.semantic.success + '20',
    borderRadius: radius.sm,
    marginRight: 8,
  },
  badgeText: {
    ...typography.labelSmall,
    color: colors.semantic.success,
    fontSize: 9,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    marginTop: 24,
    gap: 8,
  },
  signOutText: {
    ...typography.labelLarge,
    color: colors.semantic.error,
  },
});
