import { useMutation } from "@tanstack/react-query";
import { usePolyglotProvider } from "./use-polyglot-provider";
import type { PythonProfileResult, SqlExecutionResult } from "../lib/polyglot/types";

/** Runs the mock profiling step for a Python block against a source SQL block's result. */
export function usePythonProfile() {
  const provider = usePolyglotProvider();

  return useMutation<
    PythonProfileResult,
    Error,
    { sourceBlockId: string; sourceResult: SqlExecutionResult | undefined }
  >({
    mutationFn: ({ sourceBlockId, sourceResult }) =>
      provider.runPythonProfile(sourceBlockId, sourceResult),
  });
}
