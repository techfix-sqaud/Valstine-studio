import { useQuery } from "@tanstack/react-query";
import { usePolyglotProvider } from "./use-polyglot-provider";

/** Loads the mock column-definition rows for the Data Dictionary tab. */
export function useDataDictionary() {
  const provider = usePolyglotProvider();

  return useQuery({
    queryKey: ["polyglot", "data-dictionary"],
    queryFn: () => provider.getDataDictionary(),
    staleTime: Infinity,
  });
}
