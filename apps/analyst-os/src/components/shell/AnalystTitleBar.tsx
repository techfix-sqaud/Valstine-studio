import { Database, Search, Sparkles } from "lucide-react";
import { AnalystMenuBar, type MenuDef } from "./AnalystMenuBar";

interface AnalystTitleBarProps {
  connectionLabel?: string;
  menus: MenuDef[];
  onOpenPalette: () => void;
  rightPanelOpen: boolean;
  onToggleRightPanel: () => void;
}

/**
 * Cloned from Studio's TitleBar.tsx (same h-9 bg-titlebar bar, command
 * palette affordance). analyst-os's File/Edit/View/Go/Run/Terminal/Help
 * menus (previously rendered inline in the Workbench with bespoke brand-*
 * classes) are preserved via AnalystMenuBar, restyled onto the shared tokens.
 */
export function AnalystTitleBar({
  connectionLabel,
  menus,
  onOpenPalette,
  rightPanelOpen,
  onToggleRightPanel,
}: AnalystTitleBarProps) {
  return (
    <div className="grid h-9 shrink-0 select-none grid-cols-[1fr_minmax(200px,28rem)_1fr] items-center border-b border-panel-border bg-titlebar px-3">
      <div className="flex min-w-0 items-center gap-2 justify-self-start">
        <Database className="h-4 w-4 shrink-0 text-primary" />
        <span className="mr-1 shrink-0 text-xs font-medium tracking-wide text-titlebar-foreground">
          Valstine Analyst OS
        </span>
        <AnalystMenuBar menus={menus} />
      </div>

      <button
        onClick={onOpenPalette}
        className="hidden w-full max-w-md items-center gap-2 justify-self-center rounded-md bg-secondary/50 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-secondary sm:flex"
      >
        <Search className="h-3.5 w-3.5 shrink-0" />
        {connectionLabel && (
          <>
            <span className="max-w-[140px] shrink-0 truncate font-medium text-foreground">
              {connectionLabel}
            </span>
            <span className="shrink-0 text-muted-foreground/40">—</span>
          </>
        )}
        <span className="truncate">Search or run command</span>
        <kbd className="ml-auto shrink-0 text-[10px] opacity-60">⌘K</kbd>
      </button>

      <div className="flex items-center justify-self-end">
        <button
          onClick={onToggleRightPanel}
          title={rightPanelOpen ? "Hide assistant" : "Show assistant"}
          aria-label={rightPanelOpen ? "Hide assistant" : "Show assistant"}
          className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <Sparkles className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
