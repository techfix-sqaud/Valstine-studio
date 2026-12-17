import { useQuery } from "@tanstack/react-query";
import { usePolyglotProvider } from "./use-polyglot-provider";

/** Loads the mock lineage DAG for the Lineage Inspector tab. */
export function useLineageGraph() {
  const provider = usePolyglotProvider();

  return useQuery({
    queryKey: ["polyglot", "lineage"],
    queryFn: () => provider.getLineage(),
    staleTime: Infinity,
  });
}
