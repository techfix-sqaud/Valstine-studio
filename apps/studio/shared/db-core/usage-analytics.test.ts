import { describe, expect, it } from "vitest";
import { aggregateUsageAnalytics, type QueryHistoryRow } from "./usage-analytics";

function row(overrides: Partial<QueryHistoryRow>): QueryHistoryRow {
  return {
    connection_id: "conn-1",
    connection_name: "test-conn",
    executed_at: "2026-07-01T12:00:00.000Z",
    execution_time: 100,
    status: "success",
    ...overrides,
  };
}

describe("aggregateUsageAnalytics", () => {
  it("reports hasData: false and zeroed stats for an empty history", () => {
    const result = aggregateUsageAnalytics([]);
    expect(result.hasData).toBe(false);
    expect(result.totalQueries).toBe(0);
    expect(result.successRate).toBeNull();
    expect(result.avgExecutionTime).toBe(0);
    expect(result.trend).toEqual([]);
    expect(result.topConnections).toEqual([]);
  });

  it("counts total, success, and error rows", () => {
    const result = aggregateUsageAnalytics([
      row({ status: "success" }),
      row({ status: "success" }),
      row({ status: "error" }),
    ]);
    expect(result.totalQueries).toBe(3);
    expect(result.successCount).toBe(2);
    expect(result.errorCount).toBe(1);
    expect(result.successRate).toBeCloseTo(66.7, 1);
    expect(result.hasData).toBe(true);
  });

  it("averages execution time", () => {
    const result = aggregateUsageAnalytics([
      row({ execution_time: 100 }),
      row({ execution_time: 200 }),
    ]);
    expect(result.avgExecutionTime).toBe(150);
  });

  it("buckets the trend by day and sorts ascending", () => {
    const result = aggregateUsageAnalytics([
      row({ executed_at: "2026-07-02T09:00:00.000Z" }),
      row({ executed_at: "2026-07-01T08:00:00.000Z" }),
      row({ executed_at: "2026-07-01T23:00:00.000Z" }),
    ]);
    expect(result.trend).toEqual([
      { date: "2026-07-01", count: 2 },
      { date: "2026-07-02", count: 1 },
    ]);
  });

  it("caps the trend at the most recent 14 days", () => {
    const rows = Array.from({ length: 20 }, (_, i) =>
      row({ executed_at: `2026-07-${String(i + 1).padStart(2, "0")}T00:00:00.000Z` }),
    );
    const result = aggregateUsageAnalytics(rows);
    expect(result.trend).toHaveLength(14);
    expect(result.trend[result.trend.length - 1].date).toBe("2026-07-20");
  });

  it("ranks top connections by count, limited to 5", () => {
    const rows = [
      ...Array.from({ length: 3 }, () => row({ connection_id: "a", connection_name: "Alpha" })),
      ...Array.from({ length: 5 }, () => row({ connection_id: "b", connection_name: "Bravo" })),
      row({ connection_id: "c", connection_name: "Charlie" }),
      row({ connection_id: "d", connection_name: "Delta" }),
      row({ connection_id: "e", connection_name: "Echo" }),
      row({ connection_id: "f", connection_name: "Foxtrot" }),
    ];
    const result = aggregateUsageAnalytics(rows);
    expect(result.topConnections).toHaveLength(5);
    expect(result.topConnections[0]).toEqual({
      connectionId: "b",
      connectionName: "Bravo",
      count: 5,
    });
    expect(result.topConnections[1].connectionId).toBe("a");
  });
});
