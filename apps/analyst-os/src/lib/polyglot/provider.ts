import type {
  AiDiagnosticSuggestion,
  ConnectionStatus,
  DataDictionaryEntry,
  KernelStatus,
  LineageGraphData,
  PythonProfileResult,
  SchemaBrowserTable,
  SqlExecutionResult,
} from "./types";

/**
 * The real-backend-ready seam for the Polyglot Notebook workspace. Every
 * caller (hooks in `src/hooks/use-*`, and through them the `polyglot/`
 * components) talks to this interface only — never to `mock-provider.ts`
 * directly outside of `use-polyglot-provider.ts`, which is the single place
 * a real implementation gets swapped in later.
 */
export interface PolyglotDataProvider {
  runSql(sql: string, blockId: string): Promise<SqlExecutionResult>;
  runPythonProfile(
    sourceBlockId: string,
    sourceResult: SqlExecutionResult | undefined,
  ): Promise<PythonProfileResult>;
  getLineage(): Promise<LineageGraphData>;
  getAiDiagnostics(): Promise<AiDiagnosticSuggestion[]>;
  getKernelStatus(): Promise<KernelStatus>;
  getSchemaBrowserTables(): Promise<SchemaBrowserTable[]>;
  getQueryLogs(): Promise<string[]>;
  getDataDictionary(): Promise<DataDictionaryEntry[]>;
  getConnectionStatus(): Promise<ConnectionStatus>;
}
