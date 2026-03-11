// app/tryon/setup.tsx - Redirects to /tryon (unified setup flow)
import { useEffect } from 'react';
import { useRouter } from 'expo-router';

export default function TryOnSetupScreen() {
  const router = useRouter();
  useEffect(() => { router.replace('/tryon'); }, []);
  return null;
}
