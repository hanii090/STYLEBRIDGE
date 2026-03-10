// app/(tabs)/profile.tsx - Profile screen with warm design
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  User,
  Sliders,
  Bell,
  Crown,
  Info,
  SignOut,
  CaretRight,
  Heart,
} from 'phosphor-react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, radius } from '../../theme/spacing';
import { Card, OutfitCard } from '../../components/ui';
import { useStore } from '../../store/useStore';
import { demoTranslations } from '../../constants/demo-data';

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

  const displaySaved = savedTranslations.length > 0 ? savedTranslations : demoTranslations.slice(0, 3);

  return (
    <View style={styles.container}>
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
          <Card variant="elevated" style={styles.profileCard}>
            <View style={styles.avatarContainer}>
              <View style={styles.avatarInner}>
                <User size={32} color={colors.text.inverse} weight="bold" />
              </View>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>
                {userProfile?.name || 'Style Explorer'}
              </Text>
              <Text style={styles.memberSince}>
                Member since {new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
              </Text>
            </View>
          </Card>
        </Animated.View>

        {/* Stats */}
        <Animated.View entering={FadeInDown.delay(150).springify()} style={styles.statsContainer}>
          {stats.map((stat) => (
            <View key={stat.label} style={styles.statItem}>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </Animated.View>

        {/* Saved Looks */}
        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Text style={styles.sectionTitle}>Saved Looks</Text>
              <Heart size={16} color={colors.accent.primary} weight="fill" />
            </View>
          </View>
          
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.savedScroll}
          >
            {displaySaved.map((item) => (
              <OutfitCard
                key={item.id}
                id={item.id}
                title={item.title}
                image={item.sourceImage}
                direction={item.direction}
                onPress={() => {
                  router.push(`/translate/${item.id}`);
                }}
                size="small"
              />
            ))}
          </ScrollView>
        </Animated.View>

        {/* Settings */}
        <Animated.View entering={FadeInDown.delay(300).springify()}>
          <Text style={styles.sectionTitle}>Settings</Text>
          
          <Card variant="elevated" style={styles.settingsCard}>
            {settingsItems.map((item, index) => (
              <Pressable
                key={item.id}
                style={[
                  styles.settingItem,
                  index < settingsItems.length - 1 && styles.settingItemBorder,
                ]}
                onPress={() => handleSettingPress(item.id)}
              >
                <View style={styles.settingIcon}>
                  <item.icon size={20} color={colors.accent.primary} weight="duotone" />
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
            ))}
          </Card>
          
          {/* Sign Out */}
          <Pressable style={styles.signOutButton} onPress={handleSignOut}>
            <SignOut size={20} color={colors.semantic.error} weight="bold" />
            <Text style={styles.signOutText}>Sign Out</Text>
          </Pressable>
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
    marginBottom: 24,
  },
  avatarContainer: {
    marginRight: 16,
  },
  avatarInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.accent.primary,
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
    justifyContent: 'space-between',
    marginBottom: 32,
    gap: 12,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    backgroundColor: colors.card.bg,
    borderRadius: radius.lg,
    shadowColor: colors.card.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  statValue: {
    ...typography.displaySmall,
    color: colors.text.primary,
  },
  statLabel: {
    ...typography.caption,
    color: colors.text.tertiary,
    marginTop: 4,
  },
  sectionHeader: {
    marginBottom: 16,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    ...typography.headlineMedium,
    color: colors.text.primary,
    marginBottom: 16,
  },
  savedScroll: {
    gap: 12,
    paddingRight: 20,
    marginBottom: 32,
  },
  settingsCard: {
    padding: 0,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  settingItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.card.border,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.accent.muted,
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
    paddingVertical: 20,
    marginTop: 20,
    gap: 8,
  },
  signOutText: {
    ...typography.labelLarge,
    color: colors.semantic.error,
  },
});
