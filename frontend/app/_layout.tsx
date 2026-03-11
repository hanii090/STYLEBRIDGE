// app/_layout.tsx - Root layout with auth guard
import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme/colors';
import { getStoredToken, getMe } from '../services/api';
import { useStore } from '../store/useStore';

function AuthGuard() {
  const router = useRouter();
  const segments = useSegments();
  const { setCurrentUser, isAuthenticated, currentUser } = useStore();

  useEffect(() => {
    const checkAuth = async () => {
      const token = getStoredToken();
      if (!token) return;
      try {
        const res = await getMe();
        if (res.user) {
          setCurrentUser(res.user);
        }
      } catch {
        // Token expired / invalid — leave as guest
      }
    };
    checkAuth();
  }, []);

  return null;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.container}>
      <View style={styles.container}>
        <StatusBar style="dark" />
        <AuthGuard />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.bg.primary },
            animation: 'fade',
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="onboarding/index" />
          <Stack.Screen name="auth/login" options={{ animation: 'fade' }} />
          <Stack.Screen name="auth/register" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="translate/analyzing"
            options={{ presentation: 'fullScreenModal', animation: 'fade' }}
          />
          <Stack.Screen
            name="translate/[id]"
            options={{ animation: 'slide_from_right' }}
          />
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
        </Stack>
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
});
