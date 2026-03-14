// components/ui/OccasionBanner.tsx — Pakistan-specific occasion awareness banner
import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Linking } from 'react-native';
import Animated, { FadeInDown, FadeOutUp, Easing } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { radius } from '../../theme/spacing';

// Upcoming Islamic calendar events (approximate Gregorian dates 2025–2027)
const ISLAMIC_EVENTS: { name: string; emoji: string; dates: string[]; color: string; shopTag: string }[] = [
  {
    name: 'Eid al-Fitr',
    emoji: '🌙',
    dates: ['2025-03-30', '2026-03-20', '2027-03-09'],
    color: '#5B9E8A',
    shopTag: 'festive',
  },
  {
    name: 'Eid al-Adha',
    emoji: '✨',
    dates: ['2025-06-07', '2026-05-27', '2027-05-17'],
    color: '#C9A96E',
    shopTag: 'festive',
  },
];

// Seasonal fashion seasons
const SEASONS: { name: string; emoji: string; months: number[]; color: string; shopTag: string; msg: string }[] = [
  {
    name: 'Lawn Season',
    emoji: '🌸',
    months: [3, 4, 5, 6, 7],
    color: '#6B9080',
    shopTag: 'casual',
    msg: 'Fresh lawn collections are here — beat the heat in style.',
  },
  {
    name: 'Wedding Season',
    emoji: '💍',
    months: [10, 11, 12, 2, 3],
    color: '#B17457',
    shopTag: 'wedding',
    msg: 'Wedding season is here — shop your bridal & guest looks.',
  },
];

function getDaysUntil(dateStr: string): number {
  const target = new Date(dateStr);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function getActiveBanner(): { title: string; subtitle: string; emoji: string; color: string; shopTag: string } | null {
  const now = new Date();
  const month = now.getMonth() + 1;

  // Check for upcoming Islamic events (within 45 days)
  for (const event of ISLAMIC_EVENTS) {
    for (const dateStr of event.dates) {
      const days = getDaysUntil(dateStr);
      if (days >= 0 && days <= 45) {
        const daysText = days === 0 ? 'Today!' : days === 1 ? 'Tomorrow!' : `in ${days} days`;
        return {
          title: `${event.name} ${daysText}`,
          subtitle: 'Find your perfect festive look',
          emoji: event.emoji,
          color: event.color,
          shopTag: event.shopTag,
        };
      }
    }
  }

  // Check seasonal banners
  for (const season of SEASONS) {
    if (season.months.includes(month)) {
      return {
        title: season.name,
        subtitle: season.msg,
        emoji: season.emoji,
        color: season.color,
        shopTag: season.shopTag,
      };
    }
  }

  return null;
}

interface OccasionBannerProps {
  onShopNow?: (tag: string) => void;
}

export const OccasionBanner: React.FC<OccasionBannerProps> = ({ onShopNow }) => {
  const [dismissed, setDismissed] = useState(false);
  const banner = getActiveBanner();

  const handleDismiss = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDismissed(true);
  }, []);

  const handleShop = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onShopNow?.(banner?.shopTag || 'festive');
  }, [banner, onShopNow]);

  if (!banner || dismissed) return null;

  return (
    <Animated.View
      entering={FadeInDown.delay(500).duration(360).easing(Easing.out(Easing.cubic))}
      exiting={FadeOutUp.duration(240)}
      style={[styles.container, { borderLeftColor: banner.color }]}
    >
      <View style={styles.left}>
        <Text style={styles.emoji}>{banner.emoji}</Text>
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>{banner.title}</Text>
        <Text style={styles.subtitle} numberOfLines={1}>{banner.subtitle}</Text>
      </View>
      <Pressable style={[styles.shopBtn, { backgroundColor: banner.color }]} onPress={handleShop}>
        <Text style={styles.shopText}>Shop</Text>
      </Pressable>
      <Pressable style={styles.closeBtn} onPress={handleDismiss} hitSlop={8}>
        <Text style={styles.closeText}>✕</Text>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card.bg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.card.border,
    borderLeftWidth: 4,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 20,
    gap: 10,
  },
  left: { width: 28, alignItems: 'center' },
  emoji: { fontSize: 20 },
  content: { flex: 1 },
  title: {
    ...typography.headlineSmall,
    color: colors.text.primary,
    marginBottom: 2,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.text.tertiary,
  },
  shopBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.md,
  },
  shopText: {
    ...typography.labelSmall,
    color: '#FFF',
    fontFamily: 'DMSans_600SemiBold',
  },
  closeBtn: {
    padding: 4,
  },
  closeText: {
    fontSize: 12,
    color: colors.text.tertiary,
  },
});
