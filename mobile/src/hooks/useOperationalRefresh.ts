import { useState, useCallback, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';

interface UseOperationalRefreshOptions {
  /** The async function to fetch data. Should handle its own error reporting if needed. */
  fetchData: () => Promise<void>;
  /** Polling interval in milliseconds. If omitted, polling is disabled. */
  pollIntervalMs?: number;
  /** Automatically run fetch on focus. Defaults to true. */
  runOnFocus?: boolean;
}

export function useOperationalRefresh({
  fetchData,
  pollIntervalMs,
  runOnFocus = true,
}: UseOperationalRefreshOptions) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const isFetchingRef = useRef(false);
  const hasInitiallyFetchedRef = useRef(false);
  const lastFetchTimeRef = useRef(0);

  // Keep a fresh reference to fetchData without adding it to dependency arrays
  // This prevents infinite render loops when fetchData is defined inline
  const fetchDataRef = useRef(fetchData);
  fetchDataRef.current = fetchData;

  const executeFetch = useCallback(async (isPullToRefresh = false) => {
    // Guard against overlapping requests
    if (isFetchingRef.current) {
      console.log('[URA] Fetch blocked: Request already in-flight');
      return;
    }

    // Enforce minimum 3000ms cooldown between fetches to prevent runaway storms
    const now = Date.now();
    if (!isPullToRefresh && now - lastFetchTimeRef.current < 3000) {
      console.log('[URA] Fetch blocked: Cooldown active (minimum 3s)');
      return;
    }

    try {
      isFetchingRef.current = true;
      if (isPullToRefresh) setIsRefreshing(true);
      
      console.log(`[URA] Fetch start (pullToRefresh=${isPullToRefresh})`);
      await fetchDataRef.current();
      lastFetchTimeRef.current = Date.now();
      console.log('[URA] Fetch complete');
    } finally {
      isFetchingRef.current = false;
      if (isPullToRefresh) setIsRefreshing(false);
      if (!hasInitiallyFetchedRef.current) {
        hasInitiallyFetchedRef.current = true;
        setIsInitialLoading(false);
      }
    }
  }, []);

  // Pull-to-refresh handler
  const onRefresh = useCallback(() => {
    executeFetch(true);
  }, [executeFetch]);

  // Focus effect for polling & focus refresh
  useFocusEffect(
    useCallback(() => {
      let intervalId: ReturnType<typeof setTimeout> | null = null;
      console.log('[URA] Screen Focus Gained');

      // Run immediately on focus if enabled
      if (runOnFocus) {
        executeFetch(false);
      }

      // Start interval if configured (minimum 3000ms)
      if (pollIntervalMs && pollIntervalMs >= 3000) {
        console.log(`[URA] Interval created: ${pollIntervalMs}ms`);
        intervalId = setInterval(() => {
          executeFetch(false);
        }, pollIntervalMs);
      } else if (pollIntervalMs && pollIntervalMs > 0 && pollIntervalMs < 3000) {
        console.warn(`[URA] Interval of ${pollIntervalMs}ms rejected. Minimum is 3000ms.`);
      }

      // Cleanup when screen loses focus
      return () => {
        console.log('[URA] Screen Blur - Cleaning up');
        if (intervalId) {
          console.log('[URA] Interval destroyed');
          clearInterval(intervalId);
        }
      };
    }, [executeFetch, pollIntervalMs, runOnFocus])
  );

  return {
    isRefreshing,
    isInitialLoading,
    onRefresh,
    executeFetch,
  };
}
