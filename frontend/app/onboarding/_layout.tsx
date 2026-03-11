// app/onboarding/_layout.tsx
import { Stack } from 'expo-router';
import { colors } from '../../theme/colors';

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg.primary },
        animation: 'fade',
      }}
    >
      <Stack.Screen name="index" options={{ animation: 'fade' }} />
      <Stack.Screen name="slides" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="quiz" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="auth-choice" options={{ animation: 'slide_from_right' }} />
    </Stack>
  );
}
