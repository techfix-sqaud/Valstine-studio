import type { DBColumn, DBTable, QueryResult } from "@valstine/core/lib/mock-data";

// Shared types for the Polyglot Notebook workspace. Everything here is a
// plain data shape — no mock-specific logic lives in this file, so a real
// backend implementation of `PolyglotDataProvider` (see provider.ts) can
// produce/consume these same types without any UI changes.

/**
 * A live SQL execution result. Intersects the app's existing `QueryResult`
 * shape (columns/rows/status/executionTime) rather than redefining it, and
 * adds the extra execution-metadata a notebook block header needs.
 */
export type SqlExecutionResult = QueryResult & {
  durationMs: number;
  rowsScanned: number;
  plan?: string[];
};

export interface ColumnProfile {
  column: string;
  type: string;
  mean: number | null;
  median: number | null;
  nullPct: number;
  histogram: { bucket: string; count: number }[];
}

export interface PythonProfileResult {
  sourceBlockId: string;
  rowCount: number;
  columns: ColumnProfile[];
  generatedAt: string;
}

export type LineageNodeKind = "table" | "model" | "block" | "dashboard";

export interface LineageNode {
  id: string;
  label: string;
  kind: LineageNodeKind;
  x: number;
  y: number;
}

export interface LineageEdge {
  from: string;
  to: string;
}

export interface LineageGraphData {
  nodes: LineageNode[];
  edges: LineageEdge[];
}

export type AiDiagnosticSeverity = "info" | "warning" | "critical";

export interface AiDiagnosticSuggestion {
  id: string;
  severity: AiDiagnosticSeverity;
  title: string;
  body: string;
}

export interface KernelStatus {
  engine: string;
  memoryUsedGb: number;
  memoryTotalGb: number;
}

export interface ConnectionStatus {
  label: string;
  latencyMs: number;
  connected: boolean;
}

export interface DataDictionaryEntry {
  table: string;
  column: string;
  type: string;
  description: string;
}

/** A schema-browser table — the existing `DBTable` shape plus a freshness label. */
export type SchemaBrowserTable = DBTable & { freshness: string };

export type { DBColumn };

export type BlockKind = "sql" | "python" | "visual";

interface NotebookBlockBase {
  id: string;
  title: string;
  collapsed?: boolean;
}

export interface SqlBlockData extends NotebookBlockBase {
  kind: "sql";
  sql: string;
  result?: SqlExecutionResult;
}

export interface PythonBlockData extends NotebookBlockBase {
  kind: "python";
  code: string;
  sourceBlockId?: string;
  profile?: PythonProfileResult;
}

export type VisualChartType = "line" | "bar";

export interface VisualBlockData extends NotebookBlockBase {
  kind: "visual";
  sourceBlockId?: string;
  chartType: VisualChartType;
}

export type NotebookBlockData = SqlBlockData | PythonBlockData | VisualBlockData;

export interface StarterWorkspace {
  blocks: NotebookBlockData[];
}
