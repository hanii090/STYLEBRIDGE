// app/_layout.tsx - Zeba root layout with auth guard + custom fonts
import React, { useEffect, useCallback, useState } from 'react';
import * as Linking from 'expo-linking';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet, View } from 'react-native';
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

SplashScreen.preventAutoHideAsync();

function AuthGuard() {
  const { setCurrentUser, addSavedLook, savedLooks } = useStore();

  useEffect(() => {
    // Init RevenueCat (anonymous until user logs in)
    initRevenueCat();
    startSession();

    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      try {
        const res = await getMe();
        if (res.user) {
          setCurrentUser(res.user);
          identifyUser(res.user.id);
        }
      } catch {
        // Session expired / invalid — leave as guest
      }
    };
    checkAuth();

    // Rehydrate saved looks from disk into Zustand store
    const rehydrateLooks = async () => {
      if (savedLooks.length > 0) return; // already populated
      try {
        const index = await getSavedLooksIndex();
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
  const [fontsLoaded] = useFonts({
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

  useEffect(() => {
    if (fontsLoaded && !storageReady) {
      hydrateStorage().then(() => {
        setStorageReady(true);
        SplashScreen.hideAsync();
      });
    }
  }, [fontsLoaded]);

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

  if (!fontsLoaded || !storageReady) return null;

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
