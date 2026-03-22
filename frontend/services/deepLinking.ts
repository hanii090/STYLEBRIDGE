// services/deepLinking.ts — Deep link handler for zeba:// scheme
// Supported routes:
//   zeba://tryon          → Home (try-on screen)
//   zeba://explore        → Explore tab
//   zeba://wardrobe       → Saved looks
//   zeba://profile        → Profile tab
//   zeba://chat           → AI chat
//   zeba://paywall        → Paywall / upgrade
//   zeba://referral/:code → Auto-fill referral code
//   zeba://look/:id       → View a specific saved look (future)

import { router } from 'expo-router';
import * as Linking from 'expo-linking';

export type DeepLinkRoute =
  | { screen: 'tryon' }
  | { screen: 'explore' }
  | { screen: 'wardrobe' }
  | { screen: 'profile' }
  | { screen: 'chat' }
  | { screen: 'paywall' }
  | { screen: 'referral'; code: string }
  | { screen: 'look'; id: string }
  | null;

/**
 * Parse a deep link URL into a structured route object.
 */
export function parseDeepLink(url: string): DeepLinkRoute {
  try {
    const parsed = Linking.parse(url);
    const path = parsed.path?.toLowerCase().replace(/^\/+/, '') || '';
    const segments = path.split('/').filter(Boolean);

    if (!segments.length) return { screen: 'tryon' };

    switch (segments[0]) {
      case 'tryon':
      case 'try-on':
        return { screen: 'tryon' };
      case 'explore':
        return { screen: 'explore' };
      case 'wardrobe':
      case 'saved':
        return { screen: 'wardrobe' };
      case 'profile':
        return { screen: 'profile' };
      case 'chat':
        return { screen: 'chat' };
      case 'paywall':
      case 'upgrade':
      case 'pro':
        return { screen: 'paywall' };
      case 'referral':
      case 'refer':
        if (segments[1]) return { screen: 'referral', code: segments[1].toUpperCase() };
        return { screen: 'profile' };
      case 'look':
        if (segments[1]) return { screen: 'look', id: segments[1] };
        return { screen: 'wardrobe' };
      default:
        return null;
    }
  } catch {
    return null;
  }
}

/**
 * Navigate to the screen indicated by a deep link route.
 */
export function navigateToDeepLink(route: DeepLinkRoute): void {
  if (!route) return;

  switch (route.screen) {
    case 'tryon':
      router.replace('/');
      break;
    case 'explore':
      router.replace('/explore' as any);
      break;
    case 'wardrobe':
      router.replace('/wardrobe' as any);
      break;
    case 'profile':
      router.replace('/profile' as any);
      break;
    case 'chat':
      router.push('/chat' as any);
      break;
    case 'paywall':
      router.push('/paywall' as any);
      break;
    case 'referral':
      // Navigate to profile — the code will be handled by the component
      router.replace('/profile' as any);
      break;
    case 'look':
      // Navigate to wardrobe — specific look viewing is a future feature
      router.replace('/wardrobe' as any);
      break;
  }
}

/**
 * Handle a raw deep link URL end-to-end.
 * Returns the parsed route if handled, or null.
 */
export function handleDeepLink(url: string): DeepLinkRoute {
  const route = parseDeepLink(url);
  if (route) {
    navigateToDeepLink(route);
  }
  return route;
}

/**
 * Generate a shareable deep link URL for a given route.
 */
export function createDeepLink(
  screen: string,
  params?: Record<string, string>,
): string {
  const base = `zeba://${screen}`;
  if (params) {
    const first = Object.values(params)[0];
    if (first) return `${base}/${first}`;
  }
  return base;
}
