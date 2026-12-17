import Editor, { type BeforeMount } from "@monaco-editor/react";
import type * as Monaco from "monaco-editor";
import type { DBConnection, QueryResult } from "@valstine/core/lib/mock-data";
import { BIStudioPanel } from "./BIStudioPanel";
import { ValstineUsageDashboard } from "./ValstineUsageDashboard";
import type { WorkbenchPillarId } from "../../lib/pillars";
import {
  accentBorderClass,
  accentSurfaceClass,
  accentTextClass,
  borderClass,
  countLines,
  cx,
  editorSurfaceClass,
  subtleSurfaceClass,
  textMutedClass,
  textStrongClass,
  wellSurfaceClass,
  type NotebookWorkspaceTab,
  type WorkspaceTab,
} from "../../lib/workbench-shared";

/**
 * Registers the hand-rolled Monaco editor themes (syntax colors, not chrome —
 * kept as-is per the Phase 1 CSS-variable-migration scope). Adds a dedicated
 * `analystos-light-modern` theme so "Light Modern" gets its own neutral-gray
 * editor chrome instead of silently reusing `analystos-light`'s blue-tinted
 * one (mirrors the "Light Modern falls back to Light" bug fixed for the
 * `--analyst-*` chrome vars in the former `themeVars` picker).
 */
export const beforeMount: BeforeMount = (monaco: typeof Monaco) => {
  monaco.editor.defineTheme("analystos-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "keyword", foreground: "81A8FF", fontStyle: "bold" },
      { token: "string", foreground: "BFD7FF" },
      { token: "number", foreground: "9EC7FF" },
      { token: "comment", foreground: "6D88AD", fontStyle: "italic" },
    ],
    colors: {
      "editor.background": "#091527",
      "editor.foreground": "#EDF4FF",
      "editorLineNumber.foreground": "#5C7398",
      "editorLineNumber.activeForeground": "#C7D9FF",
      "editor.selectionBackground": "#20437A66",
      "editor.lineHighlightBackground": "#12233D",
      "editorCursor.foreground": "#81A8FF",
      "editorWhitespace.foreground": "#1D3252",
    },
  });

  monaco.editor.defineTheme("analystos-black", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "keyword", foreground: "5B9DFF", fontStyle: "bold" },
      { token: "string", foreground: "D4D4D4" },
      { token: "number", foreground: "B5CEA8" },
      { token: "comment", foreground: "6E6E6E", fontStyle: "italic" },
    ],
    colors: {
      "editor.background": "#1f1f1f",
      "editor.foreground": "#ededed",
      "editorLineNumber.foreground": "#5a5a5a",
      "editorLineNumber.activeForeground": "#a0a0a0",
      "editor.selectionBackground": "#2a2a2a",
      "editor.lineHighlightBackground": "#262626",
      "editorCursor.foreground": "#5B9DFF",
      "editorWhitespace.foreground": "#3a3a3a",
    },
  });

  monaco.editor.defineTheme("analystos-light", {
    base: "vs",
    inherit: true,
    rules: [
      { token: "keyword", foreground: "225BB3", fontStyle: "bold" },
      { token: "string", foreground: "2E72BF" },
      { token: "number", foreground: "1C63C6" },
      { token: "comment", foreground: "6187B5", fontStyle: "italic" },
    ],
    colors: {
      "editor.background": "#FFFFFF",
      "editor.foreground": "#0F2F5C",
      "editorLineNumber.foreground": "#7F9FC8",
      "editorLineNumber.activeForeground": "#225BB3",
      "editor.selectionBackground": "#D7E6FF",
      "editor.lineHighlightBackground": "#ECF4FF",
      "editorCursor.foreground": "#225BB3",
      "editorWhitespace.foreground": "#C2D4EE",
    },
  });

  monaco.editor.defineTheme("analystos-light-modern", {
    base: "vs",
    inherit: true,
    rules: [
      { token: "keyword", foreground: "0060C2", fontStyle: "bold" },
      { token: "string", foreground: "2E6E9E" },
      { token: "number", foreground: "0B6FB0" },
      { token: "comment", foreground: "6E6E6E", fontStyle: "italic" },
    ],
    colors: {
      "editor.background": "#FFFFFF",
      "editor.foreground": "#383838",
      "editorLineNumber.foreground": "#A8A8A8",
      "editorLineNumber.activeForeground": "#0060C2",
      "editor.selectionBackground": "#D9E8FA",
      "editor.lineHighlightBackground": "#F5F5F5",
      "editorCursor.foreground": "#0060C2",
      "editorWhitespace.foreground": "#E0E0E0",
    },
  });
};

const resolveMonacoTheme = (theme: string) => {
  if (theme === "black") return "analystos-black";
  if (theme === "light-modern") return "analystos-light-modern";
  if (theme === "light") return "analystos-light";
  return "analystos-dark";
};

export interface WorkbenchEditorSurfaceProps {
  activeTab: WorkspaceTab | undefined;
  activeActivity: WorkbenchPillarId;
  theme: string;
  queryResult: QueryResult | null;
  activityMessage: string;
  aiStatusLabel: string;
  connectedLabel: string;
  connections: DBConnection[];
  logEntries: string[];
  onConnectDatabase: () => void;
  onConnectToEngine: (id: string) => void;
  onCreateNotebook: () => void;
  onCreateQuery: () => void;
  onOpenBiStudio: () => void;
  onOpenTemplateLibrary: () => void;
  queryRuntimeMs: number;
  workspaceCount: number;
  handleRunNotebookCell: (cellId: string) => void | Promise<void>;
  removeNotebookCell: (cellId: string) => void;
  updateNotebookCell: (tabId: string, cellId: string, content: string) => void;
  updateSqlTabContent: (tabId: string, content: string) => void;
}

/**
 * Replaces the original `ValstineAnalystOSWorkbench.renderEditorSurface`
 * (lines ~2418-2566 of the pre-decomposition monolith) — the per-tab-kind
 * editor surface (BI Studio panel / usage dashboard / notebook cells /
 * Monaco SQL editor). Behavior-identical; styling migrated off the bespoke
 * `--analyst-*` vars onto the shared design-token classes.
 */
export function WorkbenchEditorSurface({
  activeTab,
  activeActivity,
  theme,
  queryResult,
  activityMessage,
  aiStatusLabel,
  connectedLabel,
  connections,
  logEntries,
  onConnectDatabase,
  onConnectToEngine,
  onCreateNotebook,
  onCreateQuery,
  onOpenBiStudio,
  onOpenTemplateLibrary,
  queryRuntimeMs,
  workspaceCount,
  handleRunNotebookCell,
  removeNotebookCell,
  updateNotebookCell,
  updateSqlTabContent,
}: WorkbenchEditorSurfaceProps) {
  if (!activeTab) {
    return null;
  }

  if (activeTab.kind === "bistudio") {
    return <BIStudioPanel queryResult={queryResult} />;
  }

  if (activeTab.kind === "dashboard") {
    return (
      <ValstineUsageDashboard
        activeActivity={activeActivity}
        activityMessage={activityMessage}
        aiStatusLabel={aiStatusLabel}
        connectedLabel={connectedLabel}
        connections={connections}
        logEntries={logEntries}
        onConnectDatabase={onConnectDatabase}
        onConnectToEngine={onConnectToEngine}
        onCreateNotebook={onCreateNotebook}
        onCreateQuery={onCreateQuery}
        onOpenBiStudio={onOpenBiStudio}
        onOpenTemplateLibrary={onOpenTemplateLibrary}
        queryResult={queryResult}
        queryRuntimeMs={queryRuntimeMs}
        workspaceCount={workspaceCount}
      />
    );
  }

  if (activeTab.kind === "notebook") {
    const notebookTab = activeTab as NotebookWorkspaceTab;
    return (
      <div
        className={cx(
          "min-h-0 overflow-auto rounded-2xl border shadow-[0_20px_40px_rgba(0,0,0,0.10)]",
          borderClass,
          wellSurfaceClass,
        )}
      >
        <div className={cx("flex items-center justify-between border-b px-4 py-3 text-[12px]", borderClass, textMutedClass)}>
          <span>{notebookTab.title}</span>
          <span>{notebookTab.cells.length} cells</span>
        </div>
        <div className="space-y-4 p-4">
          {notebookTab.cells.map((cell, index) => (
            <div key={cell.id} className={cx("overflow-hidden rounded-2xl border", borderClass, editorSurfaceClass)}>
              <div
                className={cx(
                  "flex items-center justify-between border-b px-3 py-2 text-[11px] uppercase tracking-[0.18em]",
                  borderClass,
                  textMutedClass,
                )}
              >
                <span>{cell.kind === "markdown" ? `Markdown ${index + 1}` : `SQL Cell ${index + 1}`}</span>
                <div className="flex items-center gap-2">
                  {cell.kind === "sql" ? (
                    <button
                      onClick={() => handleRunNotebookCell(cell.id)}
                      className={cx("rounded-md border px-2 py-1", accentBorderClass, accentSurfaceClass, accentTextClass)}
                    >
                      Run
                    </button>
                  ) : null}
                  {notebookTab.cells.length > 1 ? (
                    <button
                      onClick={() => removeNotebookCell(cell.id)}
                      className={cx("rounded-md border px-2 py-1", borderClass, subtleSurfaceClass, textMutedClass)}
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
              </div>
              {cell.kind === "markdown" ? (
                <textarea
                  value={cell.content}
                  onChange={(event) => updateNotebookCell(notebookTab.id, cell.id, event.target.value)}
                  className={cx(
                    "min-h-[140px] w-full resize-y border-0 bg-transparent px-4 py-3 text-sm leading-6 outline-none",
                    textStrongClass,
                  )}
                />
              ) : (
                <textarea
                  value={cell.content}
                  onChange={(event) => updateNotebookCell(notebookTab.id, cell.id, event.target.value)}
                  className={cx(
                    "min-h-[180px] w-full resize-y border-0 bg-transparent px-4 py-3 font-mono text-[13px] leading-6 outline-none",
                    textStrongClass,
                  )}
                  spellCheck={false}
                />
              )}
              {cell.output?.length ? (
                <div className={cx("border-t px-4 py-3 font-mono text-[12px]", borderClass, textMutedClass)}>
                  {cell.output.map((line) => (
                    <div key={`${cell.id}-${line}`}>{line}</div>
                  ))}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className={cx(
        "min-h-0 overflow-hidden rounded-2xl border shadow-[0_20px_40px_rgba(0,0,0,0.10)]",
        borderClass,
        wellSurfaceClass,
      )}
    >
      <div className={cx("flex items-center justify-between border-b px-4 py-3 text-[12px]", borderClass, textMutedClass)}>
        <span>{activeTab.title}</span>
        <span>{countLines(activeTab.content)} lines</span>
      </div>
      <div className="h-[calc(100%-45px)] min-h-[340px]">
        <Editor
          language="sql"
          theme={resolveMonacoTheme(theme)}
          value={activeTab.content}
          beforeMount={beforeMount}
          onChange={(value) => updateSqlTabContent(activeTab.id, value ?? "")}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily: "JetBrains Mono, monospace",
            lineNumbers: "on",
            scrollBeyondLastLine: false,
            smoothScrolling: true,
            padding: { top: 14 },
            bracketPairColorization: { enabled: true },
          }}
        />
      </div>
    </div>
  );
}
