import Editor from "@monaco-editor/react";
import { beforeMount } from "../../valstineAnalystOS/WorkbenchEditorSurface";
import { NotebookBlock } from "../NotebookBlock";
import { ProfilingCard } from "../ProfilingCard";
import type { PythonBlockData, SqlBlockData } from "../../../lib/polyglot/types";

const resolveMonacoTheme = (theme: string) => {
  if (theme === "black") return "analystos-black";
  if (theme === "light-modern") return "analystos-light-modern";
  if (theme === "light") return "analystos-light";
  return "analystos-dark";
};

export interface PythonBlockProps {
  block: PythonBlockData;
  theme: string;
  running: boolean;
  collapsed: boolean;
  sourceBlock: SqlBlockData | undefined;
  onToggleCollapsed: () => void;
  onChangeCode: (code: string) => void;
  onChangeSource: (sourceBlockId: string) => void;
  sqlBlocks: SqlBlockData[];
  onRun: () => void;
  onRemove: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

/**
 * Python block: Monaco Python editor that "reads from" a prior SQL block's
 * result by variable/block reference, producing a mock auto-profiling card
 * (mean/median/null% + histograms) rather than real interpretation.
 */
export function PythonBlock({
  block,
  theme,
  running,
  collapsed,
  sourceBlock,
  onToggleCollapsed,
  onChangeCode,
  onChangeSource,
  sqlBlocks,
  onRun,
  onRemove,
  onMoveUp,
  onMoveDown,
}: PythonBlockProps) {
  return (
    <NotebookBlock
      kind="python"
      title={block.title}
      running={running}
      runDisabled={!sourceBlock?.result}
      onRun={onRun}
      onRemove={onRemove}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
      collapsed={collapsed}
      onToggleCollapsed={onToggleCollapsed}
      meta={block.profile ? <span>{block.profile.columns.length} columns profiled</span> : undefined}
    >
      <div className="flex items-center gap-2 border-b border-panel-border bg-muted px-3 py-2 text-[11px] text-muted-foreground">
        <span>reads from</span>
        <select
          value={block.sourceBlockId ?? ""}
          onChange={(event) => onChangeSource(event.target.value)}
          className="rounded border border-panel-border bg-card px-2 py-1 text-[11px] text-foreground"
        >
          <option value="" disabled>
            Select a SQL block…
          </option>
          {sqlBlocks.map((sqlBlock) => (
            <option key={sqlBlock.id} value={sqlBlock.id}>
              {sqlBlock.title}
            </option>
          ))}
        </select>
        {!sourceBlock?.result ? <span className="text-amber-500">Run the source SQL block first</span> : null}
      </div>
      <div className="h-40 border-b border-panel-border">
        <Editor
          language="python"
          theme={resolveMonacoTheme(theme)}
          value={block.code}
          beforeMount={beforeMount}
          onChange={(value) => onChangeCode(value ?? "")}
          options={{
            minimap: { enabled: false },
            fontSize: 12,
            fontFamily: "JetBrains Mono, monospace",
            lineNumbers: "on",
            scrollBeyondLastLine: false,
            smoothScrolling: true,
            padding: { top: 10 },
          }}
        />
      </div>
      <div className="p-3">
        {block.profile ? (
          <ProfilingCard profile={block.profile} />
        ) : (
          <div className="rounded-lg border border-dashed border-panel-border px-4 py-6 text-center text-sm text-muted-foreground">
            Run this block to auto-profile the referenced result set.
          </div>
        )}
      </div>
    </NotebookBlock>
  );
}
