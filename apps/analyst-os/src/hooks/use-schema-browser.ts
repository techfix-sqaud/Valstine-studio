import { useQuery } from "@tanstack/react-query";
import { usePolyglotProvider } from "./use-polyglot-provider";

/** Loads the mock table list shown in the Polyglot schema browser panel. */
export function useSchemaBrowser() {
  const provider = usePolyglotProvider();

  return useQuery({
    queryKey: ["polyglot", "schema-browser"],
    queryFn: () => provider.getSchemaBrowserTables(),
    staleTime: Infinity,
  });
}
