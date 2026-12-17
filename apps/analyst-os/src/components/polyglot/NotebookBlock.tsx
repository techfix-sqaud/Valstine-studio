import type { ReactNode } from "react";
import { ChevronDown, ChevronRight, ChevronUp, Loader2, Play, X } from "lucide-react";
import { cn } from "@valstine/ui/lib/utils";
import type { BlockKind } from "../../lib/polyglot/types";

const KIND_LABEL: Record<BlockKind, string> = {
  sql: "SQL",
  python: "Python",
  visual: "Visual Canvas",
};

const KIND_BADGE_CLASS: Record<BlockKind, string> = {
  sql: "border-accent/40 bg-accent/15 text-accent-foreground",
  python: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
  visual: "border-purple-500/30 bg-purple-500/10 text-purple-600 dark:text-purple-300",
};

export interface NotebookBlockProps {
  kind: BlockKind;
  title: string;
  meta?: ReactNode;
  running?: boolean;
  runDisabled?: boolean;
  onRun?: () => void;
  onRemove: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  children: ReactNode;
}

/**
 * Shared block chrome for every notebook block variant (SQL/Python/Visual
 * canvas): header with kind badge, title, metadata slot, Run button,
 * collapse toggle, and remove button. Mirrors the token-styled surfaces
 * used across the rest of the workbench (`border-panel-border`, `bg-card`,
 * `text-muted-foreground`) rather than any bespoke CSS-variable system.
 */
export function NotebookBlock({
  kind,
  title,
  meta,
  running,
  runDisabled,
  onRun,
  onRemove,
  onMoveUp,
  onMoveDown,
  collapsed,
  onToggleCollapsed,
  children,
}: NotebookBlockProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-panel-border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-panel-border bg-titlebar px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <button
            onClick={onToggleCollapsed}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-muted-foreground transition hover:bg-accent/50 hover:text-foreground"
            aria-label={collapsed ? "Expand block" : "Collapse block"}
          >
            {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
          <span
            className={cn(
              "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em]",
              KIND_BADGE_CLASS[kind],
            )}
          >
            {KIND_LABEL[kind]}
          </span>
          <span className="truncate text-[13px] font-medium text-foreground">{title}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {meta ? <div className="text-[11px] text-muted-foreground">{meta}</div> : null}
          {onRun ? (
            <button
              onClick={onRun}
              disabled={running || runDisabled}
              data-testid="notebook-block-run"
              className="inline-flex items-center gap-1.5 rounded-md border border-accent bg-accent px-2.5 py-1 text-[11px] font-medium text-accent-foreground transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {running ? <Loader2 className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3" />}
              {running ? "Running" : "Run"}
            </button>
          ) : null}
          {onMoveUp ? (
            <button
              onClick={onMoveUp}
              aria-label="Move block up"
              className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground transition hover:bg-accent/50 hover:text-foreground"
            >
              <ChevronUp className="h-3.5 w-3.5" />
            </button>
          ) : null}
          {onMoveDown ? (
            <button
              onClick={onMoveDown}
              aria-label="Move block down"
              className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground transition hover:bg-accent/50 hover:text-foreground"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          ) : null}
          <button
            onClick={onRemove}
            aria-label="Remove block"
            className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      {collapsed ? null : <div className="p-0">{children}</div>}
    </div>
  );
}
