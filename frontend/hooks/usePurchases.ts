// hooks/usePurchases.ts — monthly quota + credits + RevenueCat entitlement hook
import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { checkIsPro } from '../services/revenuecat';

const FREE_MONTHLY_LIMIT = 5;

function monthKey() {
  return `@tryon_usage_${new Date().toISOString().slice(0, 7)}`; // YYYY-MM
}

const CREDITS_KEY = '@tryon_credits';

export function usePurchases() {
  const [isPro, setIsPro] = useState(false);
  const [monthlyUsed, setMonthlyUsed] = useState(0);
  const [creditBalance, setCreditBalance] = useState(0);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const [pro, rawUsage, rawCredits] = await Promise.all([
      checkIsPro(),
      AsyncStorage.getItem(monthKey()),
      AsyncStorage.getItem(CREDITS_KEY),
    ]);
    setIsPro(pro);
    setMonthlyUsed(rawUsage ? parseInt(rawUsage, 10) : 0);
    setCreditBalance(rawCredits ? parseInt(rawCredits, 10) : 0);
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const freeRemaining = Math.max(0, FREE_MONTHLY_LIMIT - monthlyUsed);
  const canTryOn = isPro || freeRemaining > 0 || creditBalance > 0;

  const recordUsage = useCallback(async () => {
    const raw = await AsyncStorage.getItem(monthKey());
    const current = raw ? parseInt(raw, 10) : 0;
    const next = current + 1;
    setMonthlyUsed(next);
    await AsyncStorage.setItem(monthKey(), String(next));

    // If free allowance exhausted, deduct a credit
    if (next > FREE_MONTHLY_LIMIT) {
      const rawC = await AsyncStorage.getItem(CREDITS_KEY);
      const currentC = rawC ? parseInt(rawC, 10) : 0;
      if (currentC > 0) {
        const nextC = currentC - 1;
        setCreditBalance(nextC);
        await AsyncStorage.setItem(CREDITS_KEY, String(nextC));
      }
    }
  }, []);

  const addCredits = useCallback(async (amount: number) => {
    const raw = await AsyncStorage.getItem(CREDITS_KEY);
    const current = raw ? parseInt(raw, 10) : 0;
    const next = current + amount;
    setCreditBalance(next);
    await AsyncStorage.setItem(CREDITS_KEY, String(next));
  }, []);

  return {
    isPro,
    monthlyUsed,
    freeRemaining,
    creditBalance,
    canTryOn,
    loading,
    recordUsage,
    addCredits,
    refresh,
    FREE_MONTHLY_LIMIT,
  };
}
