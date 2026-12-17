import { describe, expect, it } from "vitest";
import { mockPolyglotProvider } from "./mock-provider";

describe("mockPolyglotProvider", () => {
  it("runSql resolves a well-shaped SqlExecutionResult", async () => {
    const result = await mockPolyglotProvider.runSql(
      "SELECT cohort_month, COUNT(DISTINCT learner_id) AS active_learners FROM analytics.student_sessions GROUP BY 1",
      "blk-1",
    );

    expect(result.status).toBe("success");
    expect(result.columns.length).toBeGreaterThan(0);
    expect(result.rows.length).toBeGreaterThan(0);
    expect(result.rowCount).toBe(result.rows.length);
    expect(result.durationMs).toBeGreaterThanOrEqual(0);
    expect(result.rowsScanned).toBeGreaterThan(0);
    expect(Array.isArray(result.plan)).toBe(true);
  });

  it("runSql falls back to the default fixture for an unrecognized query", async () => {
    const result = await mockPolyglotProvider.runSql("SELECT 1", "blk-2");
    expect(result.status).toBe("success");
    expect(result.columns).toEqual(["metric", "value"]);
  });

  it("runPythonProfile derives per-column stats from the source result", async () => {
    const sqlResult = await mockPolyglotProvider.runSql(
      "SELECT * FROM raw.demo_orders",
      "blk-1",
    );
    const profile = await mockPolyglotProvider.runPythonProfile("blk-py-1", sqlResult);

    expect(profile.sourceBlockId).toBe("blk-py-1");
    expect(profile.rowCount).toBe(sqlResult.rows.length);
    expect(profile.columns.length).toBe(sqlResult.columns.length);
    for (const column of profile.columns) {
      expect(column.nullPct).toBeGreaterThanOrEqual(0);
      expect(Array.isArray(column.histogram)).toBe(true);
    }
  });

  it("runPythonProfile returns an empty-but-valid profile with no source result", async () => {
    const profile = await mockPolyglotProvider.runPythonProfile("blk-py-2", undefined);
    expect(profile.rowCount).toBe(0);
    expect(profile.columns).toEqual([]);
  });

  it("getSchemaBrowserTables resolves tables with columns and a freshness label", async () => {
    const tables = await mockPolyglotProvider.getSchemaBrowserTables();
    expect(tables.length).toBeGreaterThan(0);
    for (const table of tables) {
      expect(table.name.length).toBeGreaterThan(0);
      expect(table.columns.length).toBeGreaterThan(0);
      expect(table.freshness.length).toBeGreaterThan(0);
    }
  });

  it("getLineage resolves a graph whose edges reference existing nodes", async () => {
    const graph = await mockPolyglotProvider.getLineage();
    const nodeIds = new Set(graph.nodes.map((node) => node.id));
    expect(graph.nodes.length).toBeGreaterThan(0);
    for (const edge of graph.edges) {
      expect(nodeIds.has(edge.from)).toBe(true);
      expect(nodeIds.has(edge.to)).toBe(true);
    }
  });

  it("getAiDiagnostics, getDataDictionary, getQueryLogs, getKernelStatus, and getConnectionStatus resolve non-empty data", async () => {
    const [diagnostics, dictionary, logs, kernel, connection] = await Promise.all([
      mockPolyglotProvider.getAiDiagnostics(),
      mockPolyglotProvider.getDataDictionary(),
      mockPolyglotProvider.getQueryLogs(),
      mockPolyglotProvider.getKernelStatus(),
      mockPolyglotProvider.getConnectionStatus(),
    ]);

    expect(diagnostics.length).toBeGreaterThan(0);
    expect(dictionary.length).toBeGreaterThan(0);
    expect(logs.length).toBeGreaterThan(0);
    expect(kernel.memoryTotalGb).toBeGreaterThan(0);
    expect(connection.label.length).toBeGreaterThan(0);
  });
});
