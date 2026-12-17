import Editor from "@monaco-editor/react";
import { beforeMount } from "../../valstineAnalystOS/WorkbenchEditorSurface";
import { NotebookBlock } from "../NotebookBlock";
import { OutputGrid } from "../OutputGrid";
import type { SqlBlockData } from "../../../lib/polyglot/types";

const resolveMonacoTheme = (theme: string) => {
  if (theme === "black") return "analystos-black";
  if (theme === "light-modern") return "analystos-light-modern";
  if (theme === "light") return "analystos-light";
  return "analystos-dark";
};

export interface SqlBlockProps {
  block: SqlBlockData;
  theme: string;
  running: boolean;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onChangeSql: (sql: string) => void;
  onRun: () => void;
  onRemove: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

/**
 * SQL execution block: Monaco SQL editor (reusing the shared `analystos-*`
 * Monaco themes registered in WorkbenchEditorSurface) + a Run action that
 * calls the mock provider and an output grid below the editor.
 */
export function SqlBlock({
  block,
  theme,
  running,
  collapsed,
  onToggleCollapsed,
  onChangeSql,
  onRun,
  onRemove,
  onMoveUp,
  onMoveDown,
}: SqlBlockProps) {
  const result = block.result;

  return (
    <NotebookBlock
      kind="sql"
      title={block.title}
      running={running}
      onRun={onRun}
      onRemove={onRemove}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
      collapsed={collapsed}
      onToggleCollapsed={onToggleCollapsed}
      meta={
        result ? (
          <span>
            {result.durationMs}ms · {result.rowCount} rows
          </span>
        ) : undefined
      }
    >
      <div className="h-48 border-b border-panel-border">
        <Editor
          language="sql"
          theme={resolveMonacoTheme(theme)}
          value={block.sql}
          beforeMount={beforeMount}
          onChange={(value) => onChangeSql(value ?? "")}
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
        {result ? (
          <OutputGrid result={result} />
        ) : (
          <div className="rounded-lg border border-dashed border-panel-border px-4 py-6 text-center text-sm text-muted-foreground">
            Run this block to see output rows.
          </div>
        )}
      </div>
    </NotebookBlock>
  );
}
