import type { PolyglotDataProvider } from "./provider";
import type {
  AiDiagnosticSuggestion,
  ColumnProfile,
  ConnectionStatus,
  DataDictionaryEntry,
  KernelStatus,
  LineageGraphData,
  PythonProfileResult,
  SchemaBrowserTable,
  SqlExecutionResult,
} from "./types";

import schemaBrowserFixture from "../../../demos/polyglot/schema-browser-sample.json";
import sqlResultsFixture from "../../../demos/polyglot/sql-results-sample.json";
import lineageFixture from "../../../demos/polyglot/lineage-sample.json";
import aiDiagnosticsFixture from "../../../demos/polyglot/ai-diagnostics-sample.json";
import dataDictionaryFixture from "../../../demos/polyglot/data-dictionary-sample.json";
import queryLogsFixture from "../../../demos/polyglot/query-logs-sample.json";

// Simulated network/engine latency so the UI has something real to show a
// "Running..." state for. No network calls happen anywhere in this file.
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type SqlResultFixture = {
  columns: string[];
  rows: Record<string, unknown>[];
  rowsScanned: number;
  plan: string[];
};

const sqlResults = sqlResultsFixture as Record<string, SqlResultFixture>;

/** Picks a canned result fixture by loosely matching keywords in the SQL text. */
function pickSqlFixture(sql: string): SqlResultFixture {
  const lower = sql.toLowerCase();
  if (lower.includes("student_sessions") && lower.includes("cohort")) {
    return sqlResults.cohortGrowth;
  }
  if (lower.includes("demo_orders")) {
    return sqlResults.regionOrders;
  }
  if (lower.includes("campus")) {
    return sqlResults.campusRollup;
  }
  return sqlResults.default;
}

function getNumeric(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string") {
    const parsed = Number(value.replace(/[$,%\s]/g, ""));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function inferColumnType(rows: Record<string, unknown>[], column: string): string {
  const sample = rows.find((row) => row[column] !== null && row[column] !== undefined)?.[column];
  if (typeof sample === "number") {
    return Number.isInteger(sample) ? "INTEGER" : "DECIMAL";
  }
  if (typeof sample === "boolean") return "BOOLEAN";
  if (typeof sample === "string" && /^\d{4}-\d{2}(-\d{2})?$/.test(sample)) return "DATE";
  return "VARCHAR";
}

/** Builds a small histogram (<=6 buckets) for a numeric or categorical column. */
function buildHistogram(rows: Record<string, unknown>[], column: string): { bucket: string; count: number }[] {
  const values = rows.map((row) => row[column]);
  const numericValues = values.map(getNumeric).filter((v): v is number => v !== null);

  if (numericValues.length >= values.length / 2 && numericValues.length > 0) {
    const min = Math.min(...numericValues);
    const max = Math.max(...numericValues);
    const bucketCount = Math.min(5, Math.max(1, new Set(numericValues).size));
    const span = max - min || 1;
    const buckets = Array.from({ length: bucketCount }, (_, i) => ({
      bucket: `${Math.round(min + (span * i) / bucketCount)}–${Math.round(min + (span * (i + 1)) / bucketCount)}`,
      count: 0,
    }));
    numericValues.forEach((value) => {
      const idx = Math.min(
        bucketCount - 1,
        Math.floor(((value - min) / span) * bucketCount),
      );
      buckets[idx].count += 1;
    });
    return buckets;
  }

  const counts = new Map<string, number>();
  values.forEach((value) => {
    const key = value === null || value === undefined ? "NULL" : String(value);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });
  return Array.from(counts.entries())
    .slice(0, 6)
    .map(([bucket, count]) => ({ bucket, count }));
}

function profileColumn(rows: Record<string, unknown>[], column: string): ColumnProfile {
  const values = rows.map((row) => row[column]);
  const nullCount = values.filter((v) => v === null || v === undefined).length;
  const numericValues = values.map(getNumeric).filter((v): v is number => v !== null).sort((a, b) => a - b);

  const mean = numericValues.length
    ? numericValues.reduce((sum, v) => sum + v, 0) / numericValues.length
    : null;
  const median = numericValues.length
    ? numericValues[Math.floor(numericValues.length / 2)]
    : null;

  return {
    column,
    type: inferColumnType(rows, column),
    mean: mean !== null ? Math.round(mean * 100) / 100 : null,
    median: median !== null ? Math.round(median * 100) / 100 : null,
    nullPct: values.length ? Math.round((nullCount / values.length) * 1000) / 10 : 0,
    histogram: buildHistogram(rows, column),
  };
}

/**
 * The mock implementation of `PolyglotDataProvider`. Reads only from the
 * `demos/polyglot/*.json` fixtures + light client-side derivation (Python
 * profiling is computed from a source SQL block's live result rather than
 * from a separate fixture, since that's closer to how a real profiler would
 * behave). No network calls — everything resolves after a short simulated
 * delay so the UI has a real "running" state to exercise.
 */
export const mockPolyglotProvider: PolyglotDataProvider = {
  async runSql(sql: string, _blockId: string): Promise<SqlExecutionResult> {
    const start = performance.now();
    await wait(220 + Math.random() * 180);
    const fixture = pickSqlFixture(sql);
    const durationMs = Math.round(performance.now() - start);
    return {
      columns: fixture.columns,
      rows: fixture.rows,
      rowCount: fixture.rows.length,
      executionTime: durationMs,
      status: "success",
      durationMs,
      rowsScanned: fixture.rowsScanned,
      plan: fixture.plan,
    };
  },

  async runPythonProfile(
    sourceBlockId: string,
    sourceResult: SqlExecutionResult | undefined,
  ): Promise<PythonProfileResult> {
    await wait(180 + Math.random() * 140);
    const rows = sourceResult?.rows ?? [];
    const columns = sourceResult?.columns ?? [];
    return {
      sourceBlockId,
      rowCount: rows.length,
      columns: columns.map((column) => profileColumn(rows, column)),
      generatedAt: new Date().toISOString(),
    };
  },

  async getLineage(): Promise<LineageGraphData> {
    await wait(150);
    return lineageFixture as LineageGraphData;
  },

  async getAiDiagnostics(): Promise<AiDiagnosticSuggestion[]> {
    await wait(150);
    return aiDiagnosticsFixture as AiDiagnosticSuggestion[];
  },

  async getKernelStatus(): Promise<KernelStatus> {
    await wait(80);
    // Lightly animated: jitter memory usage a small amount each call so the
    // badge feels alive without pretending to be a real kernel.
    const jitter = (Math.random() - 0.5) * 0.15;
    return {
      engine: "DuckDB Kernel",
      memoryUsedGb: Math.round((1.2 + jitter) * 100) / 100,
      memoryTotalGb: 16,
    };
  },

  async getSchemaBrowserTables(): Promise<SchemaBrowserTable[]> {
    await wait(200);
    return schemaBrowserFixture as SchemaBrowserTable[];
  },

  async getQueryLogs(): Promise<string[]> {
    await wait(100);
    return queryLogsFixture as string[];
  },

  async getDataDictionary(): Promise<DataDictionaryEntry[]> {
    await wait(150);
    return dataDictionaryFixture as DataDictionaryEntry[];
  },

  async getConnectionStatus(): Promise<ConnectionStatus> {
    await wait(60);
    return {
      label: "Snowflake: Connected",
      latencyMs: 38 + Math.round(Math.random() * 12),
      connected: true,
    };
  },
};
