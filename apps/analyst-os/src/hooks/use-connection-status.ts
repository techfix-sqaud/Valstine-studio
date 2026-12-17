import { useQuery } from "@tanstack/react-query";
import { usePolyglotProvider } from "./use-polyglot-provider";

/** Polls the mock connection-status badge shown in the Polyglot top bar. */
export function useConnectionStatus() {
  const provider = usePolyglotProvider();

  return useQuery({
    queryKey: ["polyglot", "connection-status"],
    queryFn: () => provider.getConnectionStatus(),
    refetchInterval: 20_000,
  });
}
