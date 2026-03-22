// components/ToastProvider.tsx — Global toast notification system
import React, { createContext, useContext, useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Dimensions,
  AccessibilityInfo,
} from 'react-native';
import Animated, {
  SlideInUp,
  SlideOutUp,
  Layout,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckIcon, CloseIcon, Warning, InfoIcon } from '../icons';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';

const { width: SCREEN_W } = Dimensions.get('window');

// ── Types ────────────────────────────────────────────────────────────────────

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastAction {
  label: string;
  onPress: () => void;
}

export interface ToastConfig {
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
  action?: ToastAction;
}

interface ToastItem extends ToastConfig {
  id: string;
}

interface ToastContextValue {
  show: (config: ToastConfig) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
  dismiss: (id: string) => void;
  dismissAll: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

// ── Toast appearance config ──────────────────────────────────────────────────

const TOAST_STYLES: Record<ToastType, { bg: string; border: string; icon: string }> = {
  success: { bg: '#EDF7F0', border: colors.semantic.success, icon: colors.semantic.success },
  error:   { bg: '#FAEDED', border: colors.semantic.error,   icon: colors.semantic.error },
  warning: { bg: '#FFF8ED', border: colors.semantic.warning, icon: colors.semantic.warning },
  info:    { bg: '#EDF3F7', border: colors.semantic.info,    icon: colors.semantic.info },
};

const TOAST_ICONS: Record<ToastType, React.FC<any>> = {
  success: CheckIcon,
  error: CloseIcon,
  warning: Warning,
  info: InfoIcon,
};

const MAX_VISIBLE = 3;
const DEFAULT_DURATION = 3000;

// ── Single Toast Component ───────────────────────────────────────────────────

function Toast({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: (id: string) => void;
}) {
  const style = TOAST_STYLES[item.type];
  const IconComponent = TOAST_ICONS[item.type];

  return (
    <Animated.View
      entering={SlideInUp.duration(300).springify().damping(18)}
      exiting={SlideOutUp.duration(200)}
      layout={Layout.springify().damping(18)}
      style={[
        styles.toast,
        { backgroundColor: style.bg, borderLeftColor: style.border },
      ]}
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
    >
      <View style={[styles.iconContainer, { backgroundColor: style.border }]}>
        <IconComponent size={16} color="#FFFFFF" weight="bold" />
      </View>

      <View style={styles.content}>
        {item.title && <Text style={styles.title}>{item.title}</Text>}
        <Text style={styles.message} numberOfLines={3}>{item.message}</Text>
        {item.action && (
          <Pressable
            onPress={() => {
              item.action!.onPress();
              onDismiss(item.id);
            }}
            style={styles.actionButton}
            accessibilityRole="button"
            accessibilityLabel={item.action.label}
          >
            <Text style={[styles.actionText, { color: style.border }]}>
              {item.action.label}
            </Text>
          </Pressable>
        )}
      </View>

      <Pressable
        onPress={() => onDismiss(item.id)}
        style={styles.dismissButton}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="Dismiss notification"
      >
        <CloseIcon size={14} color={colors.text.tertiary} />
      </Pressable>
    </Animated.View>
  );
}

// ── Provider ─────────────────────────────────────────────────────────────────

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const idCounter = useRef(0);

  const dismiss = useCallback((id: string) => {
    if (timers.current[id]) {
      clearTimeout(timers.current[id]);
      delete timers.current[id];
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissAll = useCallback(() => {
    Object.values(timers.current).forEach(clearTimeout);
    timers.current = {};
    setToasts([]);
  }, []);

  const show = useCallback((config: ToastConfig) => {
    const id = `toast_${++idCounter.current}_${Date.now()}`;
    const duration = config.duration ?? DEFAULT_DURATION;
    const item: ToastItem = { ...config, id };

    setToasts((prev) => {
      const next = [item, ...prev];
      // Evict oldest if over max
      if (next.length > MAX_VISIBLE) {
        const evicted = next.slice(MAX_VISIBLE);
        evicted.forEach((t) => {
          if (timers.current[t.id]) {
            clearTimeout(timers.current[t.id]);
            delete timers.current[t.id];
          }
        });
        return next.slice(0, MAX_VISIBLE);
      }
      return next;
    });

    // Announce to screen readers
    AccessibilityInfo.announceForAccessibility(
      `${config.type}: ${config.title ? config.title + '. ' : ''}${config.message}`
    );

    // Auto-dismiss
    if (duration > 0) {
      timers.current[id] = setTimeout(() => dismiss(id), duration);
    }
  }, [dismiss]);

  const success = useCallback(
    (message: string, title?: string) => show({ type: 'success', message, title }),
    [show],
  );
  const error = useCallback(
    (message: string, title?: string) => show({ type: 'error', message, title }),
    [show],
  );
  const warning = useCallback(
    (message: string, title?: string) => show({ type: 'warning', message, title }),
    [show],
  );
  const info = useCallback(
    (message: string, title?: string) => show({ type: 'info', message, title }),
    [show],
  );

  const ctx: ToastContextValue = { show, success, error, warning, info, dismiss, dismissAll };

  return (
    <ToastContext.Provider value={ctx}>
      {children}
      {/* Toast container — rendered above everything */}
      {toasts.length > 0 && (
        <View
          style={[styles.container, { top: insets.top + 8 }]}
          pointerEvents="box-none"
        >
          {toasts.map((item) => (
            <Toast key={item.id} item={item} onDismiss={dismiss} />
          ))}
        </View>
      )}
    </ToastContext.Provider>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    alignItems: 'center',
    gap: 8,
  },
  toast: {
    width: '100%',
    maxWidth: SCREEN_W - 32,
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderLeftWidth: 4,
    // Shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  iconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 1,
  },
  content: {
    flex: 1,
    marginRight: 8,
  },
  title: {
    ...typography.labelMedium,
    color: colors.text.primary,
    marginBottom: 2,
  },
  message: {
    ...typography.bodySmall,
    color: colors.text.secondary,
    lineHeight: 18,
  },
  actionButton: {
    marginTop: 6,
    paddingVertical: 4,
    paddingHorizontal: 0,
    alignSelf: 'flex-start',
  },
  actionText: {
    ...typography.labelSmall,
    fontWeight: '600',
  },
  dismissButton: {
    padding: 4,
    marginTop: 2,
  },
});
