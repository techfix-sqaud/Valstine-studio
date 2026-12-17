import { Command, Database, Cpu, Search } from "lucide-react";
import { useConnectionStatus } from "../../hooks/use-connection-status";
import { useKernelStatus } from "../../hooks/use-kernel-status";

export interface PolyglotTopBarProps {
  onOpenPalette: () => void;
}

/**
 * Top bar row: omnibox/search trigger that opens the shared command palette,
 * a connection-status badge, and a kernel/memory badge — both backed by the
 * mock provider through react-query hooks.
 */
export function PolyglotTopBar({ onOpenPalette }: PolyglotTopBarProps) {
  const { data: connection } = useConnectionStatus();
  const { data: kernel } = useKernelStatus();

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-panel-border bg-titlebar px-3 py-2">
      <button
        onClick={onOpenPalette}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-panel-border bg-card px-3 py-1.5 text-left text-[12px] text-muted-foreground transition hover:border-accent"
      >
        <Search className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">Search tables, SQL models, or variables...</span>
        <span className="ml-auto flex shrink-0 items-center gap-1 rounded border border-panel-border bg-muted px-1.5 py-0.5 text-[10px]">
          <Command className="h-2.5 w-2.5" />P
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-panel-border bg-card px-3 py-1.5 text-[11px] text-foreground">
        <Database className="h-3.5 w-3.5 text-emerald-500" />
        {connection ? (
          <span>
            {connection.label} · {connection.latencyMs}ms
          </span>
        ) : (
          <span className="text-muted-foreground">Connecting…</span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-panel-border bg-card px-3 py-1.5 text-[11px] text-foreground">
        <Cpu className="h-3.5 w-3.5 text-accent-foreground" />
        {kernel ? (
          <span>
            {kernel.engine}: {kernel.memoryUsedGb.toFixed(1)} GB / {kernel.memoryTotalGb} GB
          </span>
        ) : (
          <span className="text-muted-foreground">Loading kernel status…</span>
        )}
      </div>
    </div>
  );
}
