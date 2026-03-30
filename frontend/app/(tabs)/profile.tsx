// app/(tabs)/profile.tsx - Zeba Profile screen (modernized)
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  Switch,
  AppState,
  Share,
  TextInput,
  Alert,
  RefreshControl,
} from 'react-native';
import Animated, { FadeInDown, Easing } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  User,
  SliderIcon as Sliders,
  Bell,
  Crown,
  Info,
  SignOut,
  ChevronRightIcon as CaretRight,
  Heart,
  Palette,
  TShirt,
  Sparkle,
  ChatIcon as ChatCircleDots,
  Star,
  Camera,
  GalleryIcon,
} from '../../icons';
import {
  getCameraPermissionStatus,
  getMediaLibraryPermissionStatus,
  requestCameraPermission,
  requestMediaLibraryPermission,
  openAppSettings,
  type PermissionStatus,
} from '../../services/imageUtils';
import * as Clipboard from 'expo-clipboard';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';
import { Card } from '../../components/ui';
import { useStore } from '../../store/useStore';
import { logout as apiLogout, getReferralCode, claimReferralCode } from '../../services/api';
import { getOnboardingQuiz } from '../../services/storage';
import { useToast } from '../../components/ToastProvider';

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
    title: 'About Zeba',
    subtitle: 'Version 1.0.0',
  },
];

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    currentUser, userProfile,
    wardrobeItems, savedLooks, setHasCompletedOnboarding, logoutUser,
  } = useStore();
  const quiz = getOnboardingQuiz();
  const toast = useToast();

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const { getMe } = await import('../../services/api');
      const res = await getMe();
      if (res.user) {
        const { setCurrentUser } = useStore.getState();
        setCurrentUser(res.user);
      }
      // Re-fetch referral data
      const refRes = await getReferralCode();
      if (refRes.success) {
        setReferralCode(refRes.referral_code);
        setReferralClaims(refRes.claims);
      }
    } catch {}
    setRefreshing(false);
  }, []);

  // Referral code state
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [referralClaims, setReferralClaims] = useState(0);
  const [referralCopied, setReferralCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [claimInput, setClaimInput] = useState('');
  const [claiming, setClaiming] = useState(false);
  const [alreadyClaimed, setAlreadyClaimed] = useState(false);

  useEffect(() => {
    if (currentUser) {
      getReferralCode()
        .then((data) => {
          setReferralCode(data.referral_code);
          setReferralClaims(data.claims || 0);
        })
        .catch(() => {});
      // Check if user already claimed a referral
      if (currentUser.referred_by) setAlreadyClaimed(true);
    }
  }, [currentUser]);

  const handleClaimCode = useCallback(async () => {
    const code = claimInput.trim().toUpperCase();
    if (!code) {
      toast.warning('Please enter a referral code.');
      return;
    }
    if (code.length < 4) {
      toast.warning('Referral codes are at least 4 characters.');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setClaiming(true);
    try {
      const res = await claimReferralCode(code);
      toast.success(res.message || 'Referral claimed!');
      setAlreadyClaimed(true);
      setClaimInput('');
    } catch (err: any) {
      const detail = err?.message || 'Could not claim this code. Please try again.';
      toast.error(detail, 'Referral Error');
    } finally {
      setClaiming(false);
    }
  }, [claimInput]);

  const handleCopyCode = useCallback(() => {
    if (!referralCode) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Clipboard.setStringAsync(referralCode);
    setReferralCopied(true);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setReferralCopied(false), 2000);
  }, [referralCode]);

  const handleShareCode = useCallback(async () => {
    if (!referralCode) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await Share.share({
        message: `Join me on Zeba — the AI fashion app for Pakistani & South Asian style! Use my code ${referralCode} to get started.`,
      });
    } catch {}
  }, [referralCode]);

  // Permission status state
  const [cameraStatus, setCameraStatus] = useState<PermissionStatus>({ granted: false, canAskAgain: true });
  const [libraryStatus, setLibraryStatus] = useState<PermissionStatus>({ granted: false, canAskAgain: true });

  const refreshPermissions = useCallback(async () => {
    const [cam, lib] = await Promise.all([
      getCameraPermissionStatus(),
      getMediaLibraryPermissionStatus(),
    ]);
    setCameraStatus(cam);
    setLibraryStatus(lib);
  }, []);

  useEffect(() => {
    refreshPermissions();
    // Re-check when user returns from Settings
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshPermissions();
    });
    return () => sub.remove();
  }, [refreshPermissions]);

  const handlePermissionToggle = async (type: 'camera' | 'library') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const status = type === 'camera' ? cameraStatus : libraryStatus;
    if (status.granted) {
      // Already granted — open Settings so user can revoke if desired
      openAppSettings();
    } else if (status.canAskAgain) {
      // Can still ask — request permission
      const granted = type === 'camera'
        ? await requestCameraPermission()
        : await requestMediaLibraryPermission();
      if (type === 'camera') setCameraStatus({ granted, canAskAgain: !granted });
      else setLibraryStatus({ granted, canAskAgain: !granted });
    } else {
      // Permanently denied — direct to Settings
      openAppSettings();
    }
  };

  const handleSettingPress = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (id === 'subscription') {
      router.push('/paywall');
    } else if (id === 'preferences') {
      router.push('/profile/style-profile');
    }
  };

  const handleSignOut = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await apiLogout();
    logoutUser();
    router.replace('/auth/login');
  };

  const displayName = currentUser?.name || userProfile?.name || 'Style Explorer';
  const memberSince = currentUser?.member_since || userProfile?.memberSince;
  const memberLabel = memberSince
    ? new Date(memberSince).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

  const stats = useMemo(() => [
    { label: 'Try-Ons', value: savedLooks.length || 0 },
    { label: 'Wardrobe', value: wardrobeItems.length || 0 },
    { label: 'Outfits', value: 0 },
  ], [savedLooks.length, wardrobeItems.length]);


  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 110 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accent.primary}
            colors={[colors.accent.primary]}
          />
        }
      >
        {/* Profile Header */}
        <Animated.View entering={FadeInDown.delay(100).duration(600).easing(Easing.out(Easing.cubic))}>
          <View style={styles.profileCard}>
            <View style={styles.avatarContainer}>
              <View style={styles.avatarRing}>
                <LinearGradient
                  colors={[colors.accent.gradient1, colors.accent.gradient2]}
                  style={styles.avatarInner}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Text style={styles.avatarInitials}>
                    {displayName.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase()}
                  </Text>
                </LinearGradient>
              </View>
            </View>
            <Text style={styles.profileName}>{displayName}</Text>
            <Text style={styles.memberSince}>Member since {memberLabel}</Text>
          </View>
        </Animated.View>

        {/* Stats */}
        <Animated.View entering={FadeInDown.delay(200).duration(600).easing(Easing.out(Easing.cubic))} style={styles.statsContainer}>
          {stats.map((stat, i) => (
            <React.Fragment key={stat.label}>
              {i > 0 && <View style={styles.statDivider} />}
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            </React.Fragment>
          ))}
        </Animated.View>

        {/* Referral Card */}
        {referralCode && (
          <Animated.View entering={FadeInDown.delay(300).duration(600).easing(Easing.out(Easing.cubic))} style={styles.referralCard}>
            <View style={styles.referralHeader}>
              <Text style={styles.referralTitle}>Invite Friends</Text>
              {referralClaims > 0 && (
                <View style={styles.referralBadge}>
                  <Text style={styles.referralBadgeText}>{referralClaims} joined</Text>
                </View>
              )}
            </View>
            <Text style={styles.referralSub}>Share your code and grow the Zeba community</Text>
            <View style={styles.referralCodeRow}>
              <Text style={styles.referralCodeText}>{referralCode}</Text>
              <Pressable style={styles.referralCopyBtn} onPress={handleCopyCode}>
                <Text style={styles.referralCopyText}>{referralCopied ? '✓ Copied' : 'Copy'}</Text>
              </Pressable>
            </View>
            <Pressable style={styles.referralShareBtn} onPress={handleShareCode}>
              <Text style={styles.referralShareText}>Share via WhatsApp / iMessage</Text>
            </Pressable>
            {!alreadyClaimed && (
              <View style={styles.claimSection}>
                <Text style={styles.claimLabel}>Have a friend's code?</Text>
                <View style={styles.claimRow}>
                  <TextInput
                    style={styles.claimInput}
                    value={claimInput}
                    onChangeText={setClaimInput}
                    placeholder="Enter code"
                    placeholderTextColor={colors.text.tertiary}
                    autoCapitalize="characters"
                    maxLength={8}
                  />
                  <Pressable
                    style={[styles.claimBtn, (!claimInput.trim() || claiming) && styles.claimBtnDisabled]}
                    onPress={handleClaimCode}
                    disabled={!claimInput.trim() || claiming}
                  >
                    <Text style={styles.claimBtnText}>{claiming ? 'Claiming...' : 'Claim'}</Text>
                  </Pressable>
                </View>
              </View>
            )}
            {alreadyClaimed && (
              <Text style={styles.claimDone}>You've already used a referral code</Text>
            )}
          </Animated.View>
        )}

        {/* Style Preferences */}
        {quiz && (
          <Animated.View entering={FadeInDown.delay(350).duration(600).easing(Easing.out(Easing.cubic))} style={styles.styleCard}>
            <View style={styles.styleCardHeader}>
              <Star size={16} color={colors.accent.primary} weight="fill" />
              <Text style={styles.styleCardTitle}>My Style Profile</Text>
              <Pressable onPress={() => router.push('/onboarding/quiz' as any)} style={styles.editBtn}>
                <Text style={styles.editBtnText}>Edit</Text>
              </Pressable>
            </View>
            {quiz.aesthetics.length > 0 && (
              <View style={styles.prefRow}>
                <Text style={styles.prefLabel}>Aesthetics</Text>
                <View style={styles.prefChips}>
                  {quiz.aesthetics.map(a => (
                    <View key={a} style={styles.prefChip}><Text style={styles.prefChipText}>{a}</Text></View>
                  ))}
                </View>
              </View>
            )}
            {quiz.occasions.length > 0 && (
              <View style={styles.prefRow}>
                <Text style={styles.prefLabel}>Occasions</Text>
                <View style={styles.prefChips}>
                  {quiz.occasions.slice(0, 3).map(o => (
                    <View key={o} style={styles.prefChip}><Text style={styles.prefChipText}>{o}</Text></View>
                  ))}
                </View>
              </View>
            )}
            {quiz.gender && (
              <View style={styles.prefRow}>
                <Text style={styles.prefLabel}>Shopping For</Text>
                <View style={[styles.prefChip, { backgroundColor: colors.accent.muted }]}>
                  <Text style={[styles.prefChipText, { color: colors.accent.primary }]}>{quiz.gender}</Text>
                </View>
              </View>
            )}
            {quiz.budget && (
              <View style={styles.prefRow}>
                <Text style={styles.prefLabel}>Budget</Text>
                <View style={[styles.prefChip, { backgroundColor: colors.accent.muted }]}>
                  <Text style={[styles.prefChipText, { color: colors.accent.primary }]}>{quiz.budget}</Text>
                </View>
              </View>
            )}
          </Animated.View>
        )}

        {/* Saved Try-On Looks */}
        {savedLooks.length > 0 && (
          <Animated.View entering={FadeInDown.delay(400).duration(600).easing(Easing.out(Easing.cubic))}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <Text style={styles.sectionTitle}>My Try-Ons</Text>
                <Heart size={16} color={colors.accent.primary} weight="fill" />
              </View>
              <Pressable onPress={() => router.push('/wardrobe' as any)}>
                <Text style={styles.seeAllText}>See all</Text>
              </Pressable>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.savedScroll}
            >
              {savedLooks.slice(0, 8).map((look) => (
                <Pressable
                  key={look.id}
                  style={styles.lookThumb}
                  onPress={() => router.push('/wardrobe' as any)}
                >
                  <Image
                    source={{ uri: look.fileUri || `data:image/jpeg;base64,${look.imageBase64}` }}
                    style={styles.lookThumbImage}
                    resizeMode="cover"
                  />
                </Pressable>
              ))}
            </ScrollView>
          </Animated.View>
        )}

        {/* AI Features */}
        <Animated.View entering={FadeInDown.delay(500).duration(600).easing(Easing.out(Easing.cubic))} style={styles.aiSection}>
          <Text style={styles.sectionTitle}>AI Features</Text>
          <View style={styles.aiGrid}>
            <Pressable
              style={styles.aiCard}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/profile/color-analysis'); }}
            >
              <View style={[styles.aiIcon, { backgroundColor: colors.metallic.gold + '20' }]}>
                <Palette size={24} color={colors.metallic.gold} weight="duotone" />
              </View>
              <Text style={styles.aiCardTitle}>Colour Analysis</Text>
              <Text style={styles.aiCardSubtitle}>Discover your season</Text>
            </Pressable>
            <Pressable
              style={styles.aiCard}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/outfits/generate'); }}
            >
              <View style={[styles.aiIcon, { backgroundColor: colors.accent.muted }]}>
                <Sparkle size={24} color={colors.accent.primary} weight="duotone" />
              </View>
              <Text style={styles.aiCardTitle}>Outfit Generator</Text>
              <Text style={styles.aiCardSubtitle}>AI styled looks</Text>
            </Pressable>
            <Pressable
              style={styles.aiCard}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/tryon'); }}
            >
              <View style={[styles.aiIcon, { backgroundColor: colors.semantic.success + '20' }]}>
                <TShirt size={24} color={colors.semantic.success} weight="duotone" />
              </View>
              <Text style={styles.aiCardTitle}>Virtual Try-On</Text>
              <Text style={styles.aiCardSubtitle}>See before you buy</Text>
            </Pressable>
            <Pressable
              style={styles.aiCard}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/chat'); }}
            >
              <View style={[styles.aiIcon, { backgroundColor: colors.glass.bg }]}>
                <ChatCircleDots size={24} color={colors.text.secondary} weight="duotone" />
              </View>
              <Text style={styles.aiCardTitle}>Style Chat</Text>
              <Text style={styles.aiCardSubtitle}>Ask the AI anything</Text>
            </Pressable>
            <Pressable
              style={styles.aiCard}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/profile/style-profile'); }}
            >
              <View style={[styles.aiIcon, { backgroundColor: colors.accent.muted }]}>
                <Star size={24} color={colors.accent.primary} weight="duotone" />
              </View>
              <Text style={styles.aiCardTitle}>Style Profile</Text>
              <Text style={styles.aiCardSubtitle}>Define your aesthetic</Text>
            </Pressable>
          </View>
        </Animated.View>

        {/* Permissions */}
        <Animated.View entering={FadeInDown.delay(600).duration(600).easing(Easing.out(Easing.cubic))}>
          <Text style={styles.sectionTitle}>Permissions</Text>
          <Card variant="elevated" style={styles.settingsCard}>
            <Pressable
              style={[styles.settingItem, styles.settingItemBorder]}
              onPress={() => handlePermissionToggle('camera')}
            >
              <View style={styles.settingIcon}>
                <Camera size={20} color={colors.accent.primary} weight="duotone" />
              </View>
              <View style={styles.settingContent}>
                <Text style={styles.settingTitle}>Camera</Text>
                <Text style={styles.settingSubtitle}>
                  {cameraStatus.granted
                    ? 'Enabled — tap to manage in Settings'
                    : cameraStatus.canAskAgain
                      ? 'Not yet granted — tap to enable'
                      : 'Denied — tap to enable in Settings'}
                </Text>
              </View>
              <Switch
                value={cameraStatus.granted}
                onValueChange={() => handlePermissionToggle('camera')}
                trackColor={{ false: colors.bg.tertiary, true: colors.accent.primary + '60' }}
                thumbColor={cameraStatus.granted ? colors.accent.primary : colors.text.tertiary}
                ios_backgroundColor={colors.bg.tertiary}
              />
            </Pressable>
            <Pressable
              style={styles.settingItem}
              onPress={() => handlePermissionToggle('library')}
            >
              <View style={styles.settingIcon}>
                <GalleryIcon size={20} color={colors.accent.primary} weight="duotone" />
              </View>
              <View style={styles.settingContent}>
                <Text style={styles.settingTitle}>Photo Library</Text>
                <Text style={styles.settingSubtitle}>
                  {libraryStatus.granted
                    ? 'Enabled — tap to manage in Settings'
                    : libraryStatus.canAskAgain
                      ? 'Not yet granted — tap to enable'
                      : 'Denied — tap to enable in Settings'}
                </Text>
              </View>
              <Switch
                value={libraryStatus.granted}
                onValueChange={() => handlePermissionToggle('library')}
                trackColor={{ false: colors.bg.tertiary, true: colors.accent.primary + '60' }}
                thumbColor={libraryStatus.granted ? colors.accent.primary : colors.text.tertiary}
                ios_backgroundColor={colors.bg.tertiary}
              />
            </Pressable>
          </Card>
        </Animated.View>

        {/* Settings */}
        <Animated.View entering={FadeInDown.delay(700).duration(600).easing(Easing.out(Easing.cubic))}>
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
    alignItems: 'center',
    marginBottom: 24,
    gap: 8,
  },
  avatarContainer: {
    marginBottom: 4,
  },
  avatarRing: {
    width: 76,
    height: 76,
    borderRadius: 38,
    padding: 3,
    borderWidth: 2,
    borderColor: colors.accent.primary + '30',
  },
  avatarInner: {
    width: '100%',
    height: '100%',
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitials: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 24,
    color: colors.text.inverse,
  },
  profileName: {
    ...typography.headlineLarge,
    color: colors.text.primary,
  },
  memberSince: {
    ...typography.caption,
    color: colors.text.tertiary,
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    paddingVertical: 16,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.card.border,
  },
  statValue: {
    ...typography.headlineLarge,
    color: colors.text.primary,
  },
  statLabel: {
    ...typography.caption,
    color: colors.text.tertiary,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  seeAllText: {
    fontSize: 13,
    fontFamily: 'DMSans_600SemiBold',
    color: colors.accent.primary,
  },
  lookThumb: {
    width: 100,
    height: 140,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.bg.tertiary,
  },
  lookThumbImage: {
    width: '100%',
    height: '100%',
  },
  sectionTitle: {
    ...typography.headlineMedium,
    color: colors.text.primary,
    marginBottom: 14,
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
    paddingVertical: 16,
    marginTop: 16,
    gap: 8,
    backgroundColor: colors.semantic.error + '08',
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.semantic.error + '15',
  },
  signOutText: {
    ...typography.labelLarge,
    color: colors.semantic.error,
  },
  aiSection: {
    marginBottom: 32,
  },
  aiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  aiCard: {
    width: '47%',
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.card.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  aiIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  aiCardTitle: {
    ...typography.headlineSmall,
    color: colors.text.primary,
  },
  aiCardSubtitle: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
  },
  styleCard: {
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.card.border,
    padding: 16,
    marginBottom: 24,
    gap: 12,
  },
  styleCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  styleCardTitle: {
    ...typography.headlineSmall,
    color: colors.text.primary,
    flex: 1,
  },
  editBtn: { paddingVertical: 4, paddingHorizontal: 10 },
  editBtnText: {
    ...typography.labelMedium,
    color: colors.accent.primary,
    textTransform: 'none' as any,
  },
  prefRow: { gap: 6 },
  prefLabel: {
    ...typography.labelSmall,
    color: colors.text.tertiary,
    textTransform: 'uppercase' as any,
  },
  prefChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  prefChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: colors.bg.secondary,
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  prefChipText: {
    ...typography.bodySmall,
    color: colors.text.secondary,
  },
  referralCard: {
    backgroundColor: colors.card.bg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.card.border,
    padding: 18,
    marginBottom: 20,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  referralHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  referralTitle: {
    ...typography.headlineMedium,
    color: colors.text.primary,
  },
  referralBadge: {
    backgroundColor: colors.accent.muted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  referralBadgeText: {
    ...typography.labelSmall,
    color: colors.accent.primary,
    fontSize: 11,
  },
  referralSub: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
    lineHeight: 18,
  },
  referralCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    paddingHorizontal: 14,
    paddingVertical: 12,
    justifyContent: 'space-between',
  },
  referralCodeText: {
    ...typography.headlineLarge,
    color: colors.text.primary,
    letterSpacing: 4,
  },
  referralCopyBtn: {
    backgroundColor: colors.accent.primary,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.md,
  },
  referralCopyText: {
    ...typography.labelSmall,
    color: colors.text.inverse,
    fontFamily: 'DMSans_600SemiBold',
  },
  referralShareBtn: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  referralShareText: {
    ...typography.labelMedium,
    color: colors.text.secondary,
  },
  claimSection: {
    marginTop: 4,
    gap: 6,
  },
  claimLabel: {
    ...typography.labelSmall,
    color: colors.text.tertiary,
  },
  claimRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  claimInput: {
    flex: 1,
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    ...typography.bodyMedium,
    color: colors.text.primary,
    letterSpacing: 2,
    borderWidth: 1,
    borderColor: colors.card.border,
  },
  claimBtn: {
    backgroundColor: colors.accent.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radius.md,
  },
  claimBtnDisabled: {
    opacity: 0.4,
  },
  claimBtnText: {
    ...typography.labelMedium,
    color: colors.text.inverse,
  },
  claimDone: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
    fontStyle: 'italic',
    marginTop: 4,
  },
});
