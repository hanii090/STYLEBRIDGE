// app/_layout.tsx - Zeba root layout with auth guard + custom fonts
import React, { useEffect, useCallback, useState, useRef } from 'react';
import * as Linking from 'expo-linking';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet, View, Text } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import {
  CormorantGaramond_400Regular,
  CormorantGaramond_400Regular_Italic,
  CormorantGaramond_500Medium,
  CormorantGaramond_600SemiBold,
  CormorantGaramond_600SemiBold_Italic,
  CormorantGaramond_700Bold,
} from '@expo-google-fonts/cormorant-garamond';
import {
  DMSans_400Regular,
  DMSans_400Regular_Italic,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';
import { colors } from '../theme/colors';
import { getMe } from '../services/api';
import { supabase } from '../services/supabase';
import { hydrateStorage } from '../services/storage';
import { useStore } from '../store/useStore';
import { initRevenueCat, identifyUser } from '../services/revenuecat';
import { getIndex as getSavedLooksIndex, getLookUri, lookExistsOnDisk } from '../services/lookStorage';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { ToastProvider } from '../components/ToastProvider';
import { handleDeepLink } from '../services/deepLinking';
import { startSession } from '../services/analytics';

// Keep splash screen visible while we initialize
SplashScreen.preventAutoHideAsync();

// Timeout promise helper
const withTimeout = <T,>(promise: Promise<T>, ms: number, fallback: T): Promise<T> => {
  return Promise.race([
    promise,
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms))
  ]);
};

function AuthGuard() {
  const { setCurrentUser, addSavedLook, savedLooks } = useStore();
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    
    // Init RevenueCat (anonymous until user logs in) - non-blocking
    try { initRevenueCat(); } catch {}
    try { startSession(); } catch {}

    // Check auth - non-blocking with timeout
    const checkAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;
        const res = await withTimeout(getMe(), 5000, null);
        if (res?.user) {
          setCurrentUser(res.user);
          identifyUser(res.user.id).catch(() => {});
        }
      } catch {
        // Session expired / invalid — leave as guest
      }
    };
    checkAuth();

    // Rehydrate saved looks - non-blocking with timeout
    const rehydrateLooks = async () => {
      if (savedLooks.length > 0) return;
      try {
        const index = await withTimeout(getSavedLooksIndex(), 3000, []);
        for (const meta of index) {
          if (lookExistsOnDisk(meta.id)) {
            addSavedLook({
              id: meta.id,
              imageBase64: '',
              createdAt: meta.createdAt,
              fileUri: getLookUri(meta.id),
            });
          }
        }
      } catch {
        // Disk read failed — continue with empty looks
      }
    };
    rehydrateLooks();
  }, []);

  return null;
}

export default function RootLayout() {
  const [storageReady, setStorageReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const splashHidden = useRef(false);
  
  const [fontsLoaded, fontError] = useFonts({
    CormorantGaramond_400Regular,
    CormorantGaramond_400Regular_Italic,
    CormorantGaramond_500Medium,
    CormorantGaramond_600SemiBold,
    CormorantGaramond_600SemiBold_Italic,
    CormorantGaramond_700Bold,
    DMSans_400Regular,
    DMSans_400Regular_Italic,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    'Meghan-Regular': require('../assets/fonts/Meghan-Regular.ttf'),
  });

  // Guaranteed splash hide - always runs
  const hideSplash = useCallback(async () => {
    if (splashHidden.current) return;
    splashHidden.current = true;
    try {
      await SplashScreen.hideAsync();
    } catch (e) {
      console.log('[Splash] Hide error:', e);
    }
  }, []);

  // Initialize storage with timeout - max 3 seconds
  useEffect(() => {
    if (!fontsLoaded) return;
    
    const init = async () => {
      try {
        // Hydrate storage with 3 second timeout
        await withTimeout(hydrateStorage(), 3000, undefined);
        setStorageReady(true);
      } catch (e) {
        console.log('[Init] Storage error:', e);
        // Continue anyway - app works without persisted storage
        setStorageReady(true);
      }
    };
    
    init();
  }, [fontsLoaded]);

  // Hide splash when ready - CRITICAL: always hide within 5 seconds max
  useEffect(() => {
    if (fontsLoaded && storageReady) {
      hideSplash();
    }
  }, [fontsLoaded, storageReady, hideSplash]);

  // EMERGENCY: Force hide splash after 5 seconds no matter what
  useEffect(() => {
    const emergencyTimer = setTimeout(() => {
      if (!splashHidden.current) {
        console.log('[Splash] Emergency hide triggered');
        hideSplash();
        setStorageReady(true); // Force continue
      }
    }, 5000);
    
    return () => clearTimeout(emergencyTimer);
  }, [hideSplash]);

  // Font loading error handling
  useEffect(() => {
    if (fontError) {
      console.log('[Fonts] Error loading fonts:', fontError);
      setInitError('Failed to load fonts');
      // Still hide splash and continue with system fonts
      hideSplash();
      setStorageReady(true);
    }
  }, [fontError, hideSplash]);

  // Deep link handling
  useEffect(() => {
    if (!storageReady) return;
    // Handle link that opened the app
    Linking.getInitialURL().then((url) => {
      if (url) handleDeepLink(url);
    });
    // Handle links while app is running
    const sub = Linking.addEventListener('url', ({ url }) => handleDeepLink(url));
    return () => sub.remove();
  }, [storageReady]);

  const onLayoutRootView = useCallback(() => {}, []);

  // Show error if initialization failed but still render
  if (initError && !storageReady) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <StatusBar style="dark" />
        <View style={{ padding: 20 }}>
          <Text style={{ fontSize: 16, color: colors.text.primary, marginBottom: 10 }}>
            App initialization issue
          </Text>
          <Text style={{ fontSize: 14, color: colors.text.secondary }}>
            Please restart the app
          </Text>
        </View>
      </View>
    );
  }

  // Render app even if fonts not loaded - use system fonts as fallback
  const isReady = (fontsLoaded || fontError) && storageReady;
  
  if (!isReady) {
    // Still return null but splash is guaranteed to hide by emergency timer
    return null;
  }

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={styles.container} onLayout={onLayoutRootView}>
        <ToastProvider>
        <View style={styles.container}>
          <StatusBar style="dark" />
          {storageReady && <AuthGuard />}
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bg.primary },
              animation: 'fade',
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="onboarding" />
            <Stack.Screen name="auth/login" options={{ animation: 'fade' }} />
            <Stack.Screen name="auth/register" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="auth/verify-email" options={{ animation: 'slide_from_right', gestureEnabled: false }} />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="tryon/index"
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="tryon/setup"
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="tryon/result"
              options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
            />
            <Stack.Screen
              name="outfits/generate"
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="chat/index"
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="profile/color-analysis"
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="profile/style-profile"
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="subscription"
              options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
            />
            <Stack.Screen
              name="paywall"
              options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
            />
            <Stack.Screen
              name="tryon/processing"
              options={{ presentation: 'fullScreenModal', animation: 'fade', gestureEnabled: false }}
            />
          </Stack>
        </View>
        </ToastProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
});
