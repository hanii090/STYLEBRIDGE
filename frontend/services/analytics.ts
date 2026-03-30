// services/analytics.ts — Lightweight event analytics for Zeba
// Events are logged locally and can be flushed to the backend.
// This avoids third-party SDK dependencies while still tracking key metrics.

import { safeStorage } from './safeStorage';

// ── Event Types ─────────────────────────────────────────────────────────────

export type AnalyticsEvent =
  // App lifecycle
  | 'app_open'
  | 'screen_view'
  // Onboarding & auth
  | 'onboarding_complete'
  | 'gender_selected'
  | 'occasion_selected'
  | 'aesthetic_selected'
  | 'budget_selected'
  | 'quiz_completed'
  | 'signup_started'
  | 'signup_completed'
  | 'login_completed'
  // Try-on flow
  | 'tryon_started'
  | 'tryon_outfit_uploaded'
  | 'tryon_selfie_uploaded'
  | 'tryon_completed'
  | 'tryon_failed'
  | 'outfit_analysis_viewed'
  // Looks & wardrobe
  | 'look_saved'
  | 'look_deleted'
  | 'look_shared'
  // Explore & discovery
  | 'explore_item_viewed'
  | 'explore_item_tapped'
  | 'explore_search'
  | 'filter_applied'
  | 'gender_filter_applied'
  | 'product_tapped'
  | 'shop_link_opened'
  // AI features
  | 'ai_feature_used'
  | 'color_analysis_started'
  | 'color_analysis_completed'
  | 'outfit_generated'
  | 'style_chat_opened'
  | 'style_profile_updated'
  // Suggestions
  | 'suggestion_viewed'
  | 'suggestion_clicked'
  | 'recommendation_tapped'
  // Commerce
  | 'paywall_viewed'
  | 'purchase_started'
  | 'purchase_completed'
  | 'purchase_failed'
  | 'restore_completed'
  // Social
  | 'referral_claimed'
  | 'referral_shared'
  | 'deep_link_opened'
  // Chat
  | 'chat_message_sent';

export interface AnalyticsPayload {
  event: AnalyticsEvent;
  timestamp: string;
  properties?: Record<string, string | number | boolean>;
}

// ── Storage ─────────────────────────────────────────────────────────────────

const STORAGE_KEY = '@zeba_analytics_queue';
const MAX_QUEUE_SIZE = 500;
const SESSION_KEY = '@zeba_session';

let sessionId: string | null = null;
let sessionStart: number = Date.now();

function getSessionId(): string {
  if (!sessionId) {
    sessionId = `s_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    sessionStart = Date.now();
  }
  return sessionId;
}

/**
 * Track an analytics event with optional properties.
 */
export async function track(
  event: AnalyticsEvent,
  properties?: Record<string, string | number | boolean>,
): Promise<void> {
  try {
    const payload: AnalyticsPayload = {
      event,
      timestamp: new Date().toISOString(),
      properties: {
        ...properties,
        session_id: getSessionId(),
        session_duration_s: Math.floor((Date.now() - sessionStart) / 1000),
      },
    };

    const raw = await safeStorage.getItem(STORAGE_KEY);
    const queue: AnalyticsPayload[] = raw ? JSON.parse(raw) : [];

    queue.push(payload);

    // Keep queue bounded
    const trimmed = queue.length > MAX_QUEUE_SIZE
      ? queue.slice(queue.length - MAX_QUEUE_SIZE)
      : queue;

    await safeStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Silently fail — analytics should never crash the app
  }
}

/**
 * Get all queued events (for flushing to backend).
 */
export async function getQueue(): Promise<AnalyticsPayload[]> {
  try {
    const raw = await safeStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Clear the analytics queue (after successful flush).
 */
export async function clearQueue(): Promise<void> {
  try {
    await safeStorage.removeItem(STORAGE_KEY);
  } catch {}
}

/**
 * Flush queued events to the backend.
 * Returns true if flush succeeded.
 */
export async function flushToBackend(apiUrl: string): Promise<boolean> {
  try {
    const queue = await getQueue();
    if (queue.length === 0) return true;

    const res = await fetch(`${apiUrl}/api/analytics/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events: queue }),
    });

    if (res.ok) {
      await clearQueue();
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Start a new session (call on app foreground).
 */
export function startSession(): void {
  sessionId = null; // Force new session ID
  getSessionId();
  track('app_open');
}

/**
 * Track a screen view.
 */
export function trackScreen(screenName: string): void {
  track('screen_view', { screen: screenName });
}

/**
 * Get analytics summary for the current device (useful for debugging).
 */
export async function getSummary(): Promise<{
  totalEvents: number;
  sessionId: string;
  oldestEvent: string | null;
  newestEvent: string | null;
}> {
  const queue = await getQueue();
  return {
    totalEvents: queue.length,
    sessionId: getSessionId(),
    oldestEvent: queue.length > 0 ? queue[0].timestamp : null,
    newestEvent: queue.length > 0 ? queue[queue.length - 1].timestamp : null,
  };
}
