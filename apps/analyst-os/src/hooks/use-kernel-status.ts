import { useQuery } from "@tanstack/react-query";
import { usePolyglotProvider } from "./use-polyglot-provider";

/** Polls the mock kernel/memory badge shown in the Polyglot top bar. */
export function useKernelStatus() {
  const provider = usePolyglotProvider();

  return useQuery({
    queryKey: ["polyglot", "kernel-status"],
    queryFn: () => provider.getKernelStatus(),
    refetchInterval: 15_000,
  });
}
