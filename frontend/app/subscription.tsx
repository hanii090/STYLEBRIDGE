// app/subscription.tsx - Redirects to the real paywall (RevenueCat)
import { useEffect } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';

export default function SubscriptionScreen() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/paywall');
  }, []);

  return <View style={{ flex: 1 }} />;
}
