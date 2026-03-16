// services/networkUtils.ts - Network utilities with retry logic
import { Alert } from 'react-native';

// ── Network state detection ──────────────────────────────────────────────────
// Note: For full offline support, install @react-native-community/netinfo
// For now, we'll implement a fetch-based check

export async function isOnline(): Promise<boolean> {
  try {
    // Simple connectivity check - try to fetch a small resource
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);

    const response = await fetch('https://www.google.com/favicon.ico', {
      method: 'HEAD',
      signal: controller.signal,
      cache: 'no-cache',
    });

    clearTimeout(timeout);
    return response.ok;
  } catch {
    return false; // Assume offline if check fails
  }
}

export function subscribeToNetworkChanges(callback: (isConnected: boolean) => void): () => void {
  // Simplified version without NetInfo
  // Check connection periodically
  const interval = setInterval(async () => {
    const online = await isOnline();
    callback(online);
  }, 10000); // Check every 10 seconds

  return () => clearInterval(interval);
}

// ── Retry logic with exponential backoff ─────────────────────────────────────

export interface RetryOptions {
  maxRetries?: number;
  baseDelay?: number;
  maxDelay?: number;
  shouldRetry?: (error: any, attempt: number) => boolean;
  onRetry?: (error: any, attempt: number, nextDelay: number) => void;
}

const DEFAULT_OPTIONS: Required<RetryOptions> = {
  maxRetries: 3,
  baseDelay: 1000,
  maxDelay: 30000,
  shouldRetry: (error: any) => {
    // Retry on network errors and 5xx server errors
    if (error?.message?.includes('network') || error?.message?.includes('timeout')) return true;
    if (error?.status >= 500 && error?.status < 600) return true;
    return false;
  },
  onRetry: () => {},
};

export async function fetchWithRetry<T>(
  fetcher: () => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  let lastError: any;

  for (let attempt = 0; attempt <= opts.maxRetries; attempt++) {
    try {
      // Check if online before attempting
      if (attempt > 0) {
        const online = await isOnline();
        if (!online) {
          throw new Error('No internet connection');
        }
      }

      return await fetcher();
    } catch (error: any) {
      lastError = error;

      // Don't retry if we've exhausted attempts
      if (attempt >= opts.maxRetries) {
        break;
      }

      // Check if we should retry this error
      if (!opts.shouldRetry(error, attempt)) {
        throw error;
      }

      // Calculate delay with exponential backoff
      const delay = Math.min(
        opts.baseDelay * Math.pow(2, attempt),
        opts.maxDelay,
      );

      // Add jitter (random 0-25% variation)
      const jitter = delay * 0.25 * Math.random();
      const nextDelay = delay + jitter;

      opts.onRetry(error, attempt + 1, nextDelay);

      // Wait before retrying
      await new Promise((resolve) => setTimeout(resolve, nextDelay));
    }
  }

  throw lastError;
}

// ── Network error handling helpers ───────────────────────────────────────────

export function isNetworkError(error: any): boolean {
  const message = error?.message?.toLowerCase() || '';
  return (
    message.includes('network') ||
    message.includes('timeout') ||
    message.includes('connection') ||
    message.includes('fetch') ||
    message.includes('aborted') ||
    error?.name === 'NetworkError' ||
    error?.name === 'TypeError'
  );
}

export function isServerError(error: any): boolean {
  const status = error?.status || error?.statusCode;
  return typeof status === 'number' && status >= 500 && status < 600;
}

export function isRateLimitError(error: any): boolean {
  const status = error?.status || error?.statusCode;
  return status === 429;
}

export function getUserFriendlyErrorMessage(error: any): string {
  if (isNetworkError(error)) {
    return 'Network connection lost. Please check your internet and try again.';
  }

  if (isRateLimitError(error)) {
    return 'Too many requests. Please wait a moment and try again.';
  }

  if (isServerError(error)) {
    return 'Our servers are having trouble. Please try again in a moment.';
  }

  if (error?.message) {
    return error.message;
  }

  return 'Something went wrong. Please try again.';
}

export function showNetworkErrorAlert(error: any, onRetry?: () => void) {
  const message = getUserFriendlyErrorMessage(error);
  const buttons = onRetry
    ? [
        { text: 'Cancel', style: 'cancel' as const },
        { text: 'Try Again', onPress: onRetry },
      ]
    : [{ text: 'OK' }];

  Alert.alert('Connection Error', message, buttons);
}
