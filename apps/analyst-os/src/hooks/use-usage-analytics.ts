import { useCallback, useEffect, useState } from "react";
import * as api from "@valstine/core/lib/api";
import type { UsageAnalytics } from "@valstine/core/lib/api";

interface UsageAnalyticsState {
  data: UsageAnalytics | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

/**
 * Fetches the real usage-analytics rollup (GET /api/app/analytics/usage,
 * aggregated from query_history) so the Usage Dashboard's "Live" mode has
 * something real to show instead of the old hardcoded retention/revenue
 * arrays. See ValstineUsageDashboard's live/demo toggle for the fallback.
 */
export function useUsageAnalytics(): UsageAnalyticsState {
  const [data, setData] = useState<UsageAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .appGetUsageAnalytics()
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load usage analytics.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshToken]);

  const refresh = useCallback(() => setRefreshToken((t) => t + 1), []);

  return { data, loading, error, refresh };
}
