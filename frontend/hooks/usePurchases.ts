// hooks/usePurchases.ts — daily quota + RevenueCat entitlement hook
import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { checkIsPro } from '../services/revenuecat';

const FREE_DAILY_LIMIT = 1;

function todayKey() {
  return `@tryon_usage_${new Date().toISOString().slice(0, 10)}`;
}

export function usePurchases() {
  const [isPro, setIsPro] = useState(false);
  const [dailyUsed, setDailyUsed] = useState(0);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const [pro, rawUsage] = await Promise.all([
      checkIsPro(),
      AsyncStorage.getItem(todayKey()),
    ]);
    setIsPro(pro);
    setDailyUsed(rawUsage ? parseInt(rawUsage, 10) : 0);
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const canTryOn = isPro || dailyUsed < FREE_DAILY_LIMIT;

  const recordUsage = useCallback(async () => {
    // Read fresh from storage to avoid stale closure race
    const raw = await AsyncStorage.getItem(todayKey());
    const current = raw ? parseInt(raw, 10) : 0;
    const next = current + 1;
    setDailyUsed(next);
    await AsyncStorage.setItem(todayKey(), String(next));
  }, []);

  return { isPro, dailyUsed, canTryOn, loading, recordUsage, refresh };
}
