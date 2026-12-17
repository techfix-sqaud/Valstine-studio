import { useQuery } from "@tanstack/react-query";
import { usePolyglotProvider } from "./use-polyglot-provider";

/** Loads the mock executed-query log lines for the Query Logs tab. */
export function useQueryLogs() {
  const provider = usePolyglotProvider();

  return useQuery({
    queryKey: ["polyglot", "query-logs"],
    queryFn: () => provider.getQueryLogs(),
    staleTime: Infinity,
  });
}
