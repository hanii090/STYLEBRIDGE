// app/tryon/index.tsx - Redirects to home (new flow: home → processing → result)
import React, { useEffect } from 'react';
import { useRouter } from 'expo-router';

export default function TryOnIndex() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/');
  }, []);
  return null;
}
