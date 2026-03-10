// app/_layout.tsx - Root layout with navigation
import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme/colors';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.container}>
      <View style={styles.container}>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.bg.primary },
            animation: 'fade',
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen 
            name="translate/analyzing" 
            options={{ 
              presentation: 'fullScreenModal',
              animation: 'fade',
            }} 
          />
          <Stack.Screen 
            name="translate/[id]" 
            options={{ 
              animation: 'slide_from_right',
            }} 
          />
          <Stack.Screen 
            name="tryon/index" 
            options={{ 
              animation: 'slide_from_right',
            }} 
          />
          <Stack.Screen 
            name="tryon/result" 
            options={{ 
              presentation: 'modal',
              animation: 'slide_from_bottom',
            }} 
          />
          <Stack.Screen 
            name="subscription" 
            options={{ 
              presentation: 'modal',
              animation: 'slide_from_bottom',
            }} 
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
