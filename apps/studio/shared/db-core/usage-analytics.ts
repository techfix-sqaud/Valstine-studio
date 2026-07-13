export interface QueryHistoryRow {
  connection_id: string;
  connection_name: string;
  executed_at: string;
  execution_time: number;
  status: string;
}

export interface UsageAnalytics {
  ok: true;
  totalQueries: number;
  successCount: number;
  errorCount: number;
  successRate: number | null;
  avgExecutionTime: number;
  trend: { date: string; count: number }[];
  topConnections: { connectionId: string; connectionName: string; count: number }[];
  hasData: boolean;
}

const TREND_DAYS = 14;
const TOP_CONNECTIONS_LIMIT = 5;

/**
 * Pure aggregation over query_history rows — kept separate from the server's
 * SQLite access so it's unit-testable without spinning up Bun.serve/SQLite.
 */
export function aggregateUsageAnalytics(rows: QueryHistoryRow[]): UsageAnalytics {
  const total = rows.length;
  const successCount = rows.filter((r) => r.status === "success").length;
  const errorCount = total - successCount;
  const avgExecutionTime = total
    ? Math.round(rows.reduce((sum, r) => sum + (r.execution_time || 0), 0) / total)
    : 0;

  const byDay = new Map<string, number>();
  for (const row of rows) {
    const day = String(row.executed_at).slice(0, 10);
    byDay.set(day, (byDay.get(day) ?? 0) + 1);
  }
  const trend = [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-TREND_DAYS)
    .map(([date, count]) => ({ date, count }));

  const byConnection = new Map<
    string,
    { connectionId: string; connectionName: string; count: number }
  >();
  for (const row of rows) {
    const existing = byConnection.get(row.connection_id);
    if (existing) {
      existing.count += 1;
    } else {
      byConnection.set(row.connection_id, {
        connectionId: row.connection_id,
        connectionName: row.connection_name,
        count: 1,
      });
    }
  }
  const topConnections = [...byConnection.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, TOP_CONNECTIONS_LIMIT);

  return {
    ok: true,
    totalQueries: total,
    successCount,
    errorCount,
    successRate: total ? Math.round((successCount / total) * 1000) / 10 : null,
    avgExecutionTime,
    trend,
    topConnections,
    hasData: total > 0,
  };
}
