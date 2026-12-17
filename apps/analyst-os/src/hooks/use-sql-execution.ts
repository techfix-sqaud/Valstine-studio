import { useMutation } from "@tanstack/react-query";
import { usePolyglotProvider } from "./use-polyglot-provider";
import type { SqlExecutionResult } from "../lib/polyglot/types";

/** Runs a SQL block against the active `PolyglotDataProvider`. */
export function useSqlExecution() {
  const provider = usePolyglotProvider();

  return useMutation<SqlExecutionResult, Error, { sql: string; blockId: string }>({
    mutationFn: ({ sql, blockId }) => provider.runSql(sql, blockId),
  });
}
