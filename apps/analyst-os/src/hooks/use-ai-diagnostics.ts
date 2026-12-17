import { useQuery } from "@tanstack/react-query";
import { usePolyglotProvider } from "./use-polyglot-provider";

/** Loads the mock AI diagnostics feed for the AI Diagnostics tab. */
export function useAiDiagnostics() {
  const provider = usePolyglotProvider();

  return useQuery({
    queryKey: ["polyglot", "ai-diagnostics"],
    queryFn: () => provider.getAiDiagnostics(),
    staleTime: Infinity,
  });
}
